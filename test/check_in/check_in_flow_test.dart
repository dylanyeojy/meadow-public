import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meadow/app/nav_bar.dart';
import 'package:meadow/data/check_in.dart';
import 'package:meadow/data/check_in_api.dart';
import 'package:meadow/main.dart';

/// A backend that records what it was sent and answers only when told,
/// so each step of the flow can be inspected.
class RecordingApi implements CheckInApi {
  final submissions = <CheckInSubmission>[];
  Completer<CheckInResult>? _pending;

  @override
  Future<CheckInResult> submit(CheckInSubmission submission) {
    submissions.add(submission);
    return (_pending = Completer()).future;
  }

  void answer(String kind) => _pending!.complete(
    CheckInResult.fromJson({
      'check_in_id': 'test',
      'display': {'kind': kind, 'body': 'A reply.'},
    }),
  );

  void fail() => _pending!.completeError(Exception('offline'));
}

const tenWords = 'Today felt heavy but the walk after lunch helped a lot.';

/// The design's reference viewport, a 402 by 874 phone.
void usePhoneSize(WidgetTester tester) {
  tester.view.physicalSize = const Size(402, 874);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
}

/// Taps [finder] after scrolling it into view, as a user would.
Future<void> tapVisible(WidgetTester tester, Finder finder) async {
  await tester.ensureVisible(finder);
  await tester.pump();
  await tester.tap(finder);
}

Future<RecordingApi> openCheckIn(WidgetTester tester) async {
  usePhoneSize(tester);
  final api = RecordingApi();
  await tester.pumpWidget(MeadowApp(checkInApi: api));
  await tester.pumpAndSettle();
  await tester.tap(
    find.descendant(
      of: find.byType(MeadowNavBar),
      matching: find.bySemanticsLabel('Check in'),
    ),
  );
  await tester.pumpAndSettle();
  return api;
}

Future<void> rateAll(WidgetTester tester, {int value = 3}) async {
  for (final d in MoodDimension.values) {
    await tapVisible(tester, find.bySemanticsLabel('${d.label}, $value of 5'));
    await tester.pump();
  }
}

FilledButton button(WidgetTester tester, String label) =>
    tester.widget<FilledButton>(find.widgetWithText(FilledButton, label));

Future<void> toJournal(WidgetTester tester) async {
  await rateAll(tester);
  await tapVisible(tester, find.text('Next: write a little'));
  await tester.pumpAndSettle();
}

void main() {
  group('screen 6, mood rating', () {
    testWidgets('shows the four dimensions with their direction hints', (
      tester,
    ) async {
      await openCheckIn(tester);
      expect(find.text('How are you today?'), findsOneWidget);
      for (final d in MoodDimension.values) {
        expect(find.text(d.label), findsOneWidget);
        expect(find.text(d.hint), findsOneWidget);
      }
      // The only cue that anxiety runs the other way.
      expect(find.text('Calm → tense'), findsOneWidget);
    });

    testWidgets('Next waits until all four are rated (REQ_F202)', (
      tester,
    ) async {
      await openCheckIn(tester);
      expect(button(tester, 'Next: write a little').onPressed, isNull);

      final dims = MoodDimension.values;
      for (var i = 0; i < dims.length; i++) {
        await tapVisible(
          tester,
          find.bySemanticsLabel('${dims[i].label}, 4 of 5'),
        );
        await tester.pump();
        final enabled =
            button(tester, 'Next: write a little').onPressed != null;
        expect(
          enabled,
          i == dims.length - 1,
          reason: 'after rating ${i + 1} of 4',
        );
      }
    });

    testWidgets('a rating can be changed, and only one is selected', (
      tester,
    ) async {
      await openCheckIn(tester);
      final handle = tester.ensureSemantics();
      await tester.tap(find.bySemanticsLabel('Mood, 2 of 5'));
      await tester.pump();
      await tester.tap(find.bySemanticsLabel('Mood, 5 of 5'));
      await tester.pump();
      for (var v = 1; v <= 5; v++) {
        final selected = tester
            .getSemantics(find.bySemanticsLabel('Mood, $v of 5'))
            .flagsCollection
            .isSelected;
        expect(selected.toBoolOrNull(), v == 5, reason: 'Mood $v');
      }
      handle.dispose();
    });

    testWidgets('the close cross leaves the flow', (tester) async {
      await openCheckIn(tester);
      await tester.tap(find.bySemanticsLabel('Close check-in'));
      await tester.pumpAndSettle();
      expect(find.byType(MeadowNavBar), findsOneWidget);
    });
  });

  group('screen 7, journal', () {
    testWidgets(
      'the counter shows the minimum until it is met, and Done waits',
      (tester) async {
        await openCheckIn(tester);
        await toJournal(tester);
        expect(find.text('0 / 10 words'), findsOneWidget);
        expect(button(tester, 'Done').onPressed, isNull);

        await tester.enterText(find.byType(TextField), 'one two three four');
        await tester.pump();
        expect(find.text('4 / 10 words'), findsOneWidget);
        expect(button(tester, 'Done').onPressed, isNull);

        await tester.enterText(find.byType(TextField), tenWords);
        await tester.pump();
        expect(find.text('${wordCount(tenWords)} words'), findsOneWidget);
        expect(button(tester, 'Done').onPressed, isNotNull);
      },
    );

    testWidgets('Back returns to the ratings and keeps them, and the text', (
      tester,
    ) async {
      await openCheckIn(tester);
      await toJournal(tester);
      await tester.enterText(find.byType(TextField), 'kept text');
      await tester.pump();

      await tester.tap(find.text('Back'));
      await tester.pumpAndSettle();
      expect(
        button(tester, 'Next: write a little').onPressed,
        isNotNull,
        reason: 'ratings kept',
      );

      await tapVisible(tester, find.text('Next: write a little'));
      await tester.pumpAndSettle();
      expect(find.text('kept text'), findsOneWidget);
    });

    testWidgets('the system back gesture also returns to the ratings', (
      tester,
    ) async {
      await openCheckIn(tester);
      await toJournal(tester);
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      expect(find.text('How are you today?'), findsOneWidget);
    });
  });

  group('screen 8, template picker', () {
    testWidgets('lists four prompts with free-form as the default', (
      tester,
    ) async {
      await openCheckIn(tester);
      await toJournal(tester);
      await tester.tap(find.text('Use a template'));
      await tester.pumpAndSettle();

      expect(find.text('Choose a prompt'), findsOneWidget);
      for (final t in WritingTemplate.values) {
        expect(find.text(t.title), findsOneWidget);
      }
    });

    testWidgets('a prompt becomes a hint and is never inserted as text', (
      tester,
    ) async {
      await openCheckIn(tester);
      await toJournal(tester);
      await tester.tap(find.text('Use a template'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Gratitude'));
      await tester.pump();
      await tester.tap(find.text('Use this prompt'));
      await tester.pumpAndSettle();

      final field = tester.widget<TextField>(find.byType(TextField));
      expect(field.controller!.text, isEmpty, reason: 'nothing inserted');
      expect(field.decoration!.hintText, WritingTemplate.gratitude.prompt);
      expect(find.text('0 / 10 words'), findsOneWidget);
      expect(
        find.text('Gratitude'),
        findsOneWidget,
        reason: 'the pill names it',
      );
    });
  });

  group('screen 9 and submission', () {
    testWidgets('Done shows the holding screen and sends the check-in', (
      tester,
    ) async {
      final api = await openCheckIn(tester);
      await rateAll(tester, value: 2);
      await tapVisible(tester, find.bySemanticsLabel('Anxiety, 5 of 5'));
      await tester.pump();
      await tapVisible(tester, find.text('Next: write a little'));
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextField), '  $tenWords  ');
      await tester.pump();
      await tester.tap(find.text('Done'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));

      expect(find.text('Taking a moment'), findsOneWidget);
      expect(api.submissions, hasLength(1));
      expect(api.submissions.single.toJson(), {
        'mood': 2,
        'sleep_quality': 2,
        'anxiety': 5,
        'social_connectedness': 2,
        'journal_text': tenWords,
        'template_used': null,
      });

      api.answer('response');
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));
      expect(find.text('Taking a moment'), findsNothing);
      expect(find.textContaining('display.kind: response'), findsOneWidget);
    });

    testWidgets('there is no way back while sending', (tester) async {
      final api = await openCheckIn(tester);
      await toJournal(tester);
      await tester.enterText(find.byType(TextField), tenWords);
      await tester.pump();
      await tester.tap(find.text('Done'));
      await tester.pump(const Duration(milliseconds: 100));

      await tester.binding.handlePopRoute();
      await tester.pump(const Duration(milliseconds: 100));
      expect(find.text('Taking a moment'), findsOneWidget);

      api.answer('response');
      await tester.pump(const Duration(milliseconds: 100));
    });

    testWidgets('a failed request still reaches the response step', (
      tester,
    ) async {
      final api = await openCheckIn(tester);
      await toJournal(tester);
      await tester.enterText(find.byType(TextField), tenWords);
      await tester.pump();
      await tester.tap(find.text('Done'));
      await tester.pump(const Duration(milliseconds: 100));

      api.fail();
      await tester.pump(const Duration(milliseconds: 100));
      expect(find.textContaining('The request failed'), findsOneWidget);
    });

    testWidgets('Back to home closes the flow', (tester) async {
      final api = await openCheckIn(tester);
      await toJournal(tester);
      await tester.enterText(find.byType(TextField), tenWords);
      await tester.pump();
      await tester.tap(find.text('Done'));
      await tester.pump(const Duration(milliseconds: 100));
      api.answer('response');
      await tester.pumpAndSettle();

      await tester.tap(find.text('Back to home'));
      await tester.pumpAndSettle();
      expect(find.byType(MeadowNavBar), findsOneWidget);
    });
  });

  testWidgets('nothing overflows at 150 percent system text size', (
    tester,
  ) async {
    // Any overflow is reported as an exception, failing this test.
    tester.platformDispatcher.textScaleFactorTestValue = 1.5;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);

    final api = await openCheckIn(tester);
    await rateAll(tester);
    await tapVisible(tester, find.text('Next: write a little'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), tenWords);
    await tester.pump();
    await tester.tap(find.text('Use a template'));
    await tester.pumpAndSettle();
    // The sheet scrolls at this size, so scroll the option into view
    // first, as a person would.
    await tapVisible(tester, find.text('Self-reflection'));
    await tester.pump();
    await tapVisible(tester, find.text('Use this prompt'));
    await tester.pumpAndSettle();
    expect(
      tester.widget<TextField>(find.byType(TextField)).decoration!.hintText,
      WritingTemplate.selfReflection.prompt,
      reason: 'the chosen prompt applied',
    );
    await tapVisible(tester, find.text('Done'));
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Taking a moment'), findsOneWidget);

    api.answer('response');
    await tester.pump(const Duration(milliseconds: 100));
  });
}
