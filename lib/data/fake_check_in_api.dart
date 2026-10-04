import 'package:flutter/foundation.dart';

import 'check_in.dart';
import 'check_in_api.dart';

/// Every outcome the backend can produce, for exercising the response
/// screens before the backend exists.
enum FakeScenario {
  standard('Standard response', 10),
  gentle('Heightened caution', 11),
  unavailable('Service unavailable', 12),
  noKey('No key saved', 13),
  supportiveFallback('Heightened, generation failed', 14),
  crisis('Crisis response', 15),
  crisisFallback('Crisis, static fallback', 16);

  const FakeScenario(this.label, this.screen);

  final String label;
  final int screen;
}

/// Stands in for the backend during development. It waits as the real
/// pipeline would, then answers in the contract's exact shape, built from
/// JSON so the parsing is exercised too.
///
/// It decides nothing from what was written. The scenario is chosen by
/// hand from the development menu, because routing belongs to the backend
/// and must not be imitated in the client.
class FakeCheckInApi implements CheckInApi {
  FakeCheckInApi({
    this.delay = const Duration(milliseconds: 2500),
    FakeScenario scenario = FakeScenario.standard,
  }) : scenario = ValueNotifier(scenario);

  final Duration delay;

  /// The outcome the next submission returns.
  final ValueNotifier<FakeScenario> scenario;

  int _count = 0;

  @override
  Future<CheckInResult> submit(CheckInSubmission submission) async {
    await Future<void>.delayed(delay);
    _count++;
    return CheckInResult.fromJson({
      'check_in_id': 'fake-$_count',
      'outcome': switch (scenario.value) {
        FakeScenario.standard ||
        FakeScenario.gentle ||
        FakeScenario.crisis => 'complete',
        _ => 'no_response',
      },
      'display': _display(scenario.value),
    });
  }

  static const _hotlines = [
    {
      'name': 'MIASA Crisis Helpline',
      'number': '1800-180-066',
      'hours': '24 hours · free and confidential',
    },
    {
      'name': 'Befrienders KL',
      'number': '03-7627 2929',
      'hours': '24 hours · emotional support',
    },
  ];

  static Map<String, Object?> _display(FakeScenario s) => switch (s) {
    FakeScenario.standard => {
      'kind': 'response',
      'body':
          'It sounds like the morning carried a lot, with the deadline '
          'looping round. Getting out for that walk was a good call: '
          'stepping away for a bit often loosens things more than '
          'pushing through does.',
    },
    FakeScenario.gentle => {
      'kind': 'response_gentle',
      'body':
          'The last while sounds genuinely tough, and carrying it '
          "mostly on your own makes it heavier still. You don't have to.",
    },
    FakeScenario.unavailable => {
      'kind': 'generation_failed',
      'body': null,
      'retryable': true,
    },
    FakeScenario.noKey => {
      'kind': 'no_api_key',
      'body': null,
      'retryable': true,
    },
    FakeScenario.supportiveFallback => {
      'kind': 'supportive_fallback',
      'body': null,
      'retryable': true,
    },
    FakeScenario.crisis => {
      'kind': 'crisis',
      'body':
          'What you wrote matters, and reaching out is a strong thing '
          'to do. People are ready to talk with you right now, any hour.',
      'hotlines': _hotlines,
    },
    FakeScenario.crisisFallback => {
      'kind': 'crisis',
      'body': null,
      'hotlines': _hotlines,
      'retryable': true,
    },
  };
}
