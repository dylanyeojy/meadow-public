import 'package:flutter_test/flutter_test.dart';
import 'package:meadow/data/check_in.dart';
import 'package:meadow/data/check_in_api.dart';

/// The check-in model and its wire format, against
/// `.claude/09-api-contracts.md`.
void main() {
  group('wordCount', () {
    for (final (text, words) in [
      ('', 0),
      ('   ', 0),
      ('one', 1),
      ('one two', 2),
      ('  leading and trailing  ', 3),
      ('line\nbreaks\tand  tabs', 4),
      ("don't split contractions", 3),
    ]) {
      test('"$text" has $words', () => expect(wordCount(text), words));
    }
  });

  test('the journal minimum is 10 words (REQ_F204)', () {
    expect(minimumJournalWords, 10);
  });

  group('CheckInSubmission.toJson', () {
    final ratings = {
      MoodDimension.mood: 2,
      MoodDimension.sleepQuality: 1,
      MoodDimension.anxiety: 5,
      MoodDimension.socialConnectedness: 2,
    };
    const journal = 'one two three four five six seven eight nine ten';

    test('uses the contract field names and raw values', () {
      final json = CheckInSubmission(
        ratings: ratings,
        journalText: journal,
        template: WritingTemplate.gratitude,
      ).toJson();
      expect(json, {
        'mood': 2,
        'sleep_quality': 1,
        'anxiety': 5,
        'social_connectedness': 2,
        'journal_text': journal,
        'template_used': 'gratitude',
      });
    });

    test('sends null for free-form', () {
      final json = CheckInSubmission(
        ratings: ratings,
        journalText: journal,
        template: WritingTemplate.freeForm,
      ).toJson();
      expect(json['template_used'], isNull);
    });

    test('anxiety is sent as entered, never reversed in the client', () {
      final json = CheckInSubmission(
        ratings: {...ratings, MoodDimension.anxiety: 5},
        journalText: journal,
        template: WritingTemplate.freeForm,
      ).toJson();
      expect(json['anxiety'], 5);
    });
  });

  test('template values match the template_used column', () {
    expect(
      {for (final t in WritingTemplate.values) t.name: t.field},
      {
        'freeForm': null,
        'gratitude': 'gratitude',
        'selfReflection': 'self_reflection',
        'brainDump': 'brain_dump',
      },
    );
  });

  group('DisplayKind', () {
    test('every kind in the contract parses', () {
      for (final wire in [
        'response',
        'response_gentle',
        'crisis',
        'classification_unavailable',
        'generation_failed',
        'supportive_fallback',
        'no_api_key',
      ]) {
        expect(DisplayKind.fromWire(wire).wire, wire);
      }
    });

    test('an unknown kind is an error, not a guess', () {
      expect(() => DisplayKind.fromWire('anxiety'), throwsFormatException);
    });
  });

  test('a crisis result parses with its hotlines and no body', () {
    final result = CheckInResult.fromJson({
      'check_in_id': 'abc',
      'outcome': 'no_response',
      'display': {
        'kind': 'crisis',
        'body': null,
        'hotlines': [
          {'name': 'MIASA Crisis Helpline', 'number': '1800-180-066'},
          {'name': 'Befrienders KL', 'number': '03-7627 2929'},
        ],
        'retryable': true,
      },
    });
    expect(result.checkInId, 'abc');
    expect(result.display.kind, DisplayKind.crisis);
    expect(result.display.body, isNull);
    expect(result.display.hotlines.map((h) => h.number), [
      '1800-180-066',
      '03-7627 2929',
    ]);
    expect(result.display.retryable, isTrue);
  });
}
