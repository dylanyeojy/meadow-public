/// What the user records in a daily check-in, and what is sent to the
/// backend. Field names follow `.claude/09-api-contracts.md`.
library;

/// The four rated dimensions, each 1 to 5 (`REQ_F202`).
///
/// The hint is the only thing telling the user that anxiety runs the other
/// way, 5 being worst, so it is load-bearing: the routing core reads the
/// raw values on that assumption.
enum MoodDimension {
  mood('Mood', 'Low → bright', 'mood'),
  sleepQuality('Sleep quality', 'Poor → restful', 'sleep_quality'),
  anxiety('Anxiety', 'Calm → tense', 'anxiety'),
  socialConnectedness(
    'Social connectedness',
    'Alone → connected',
    'social_connectedness',
  );

  const MoodDimension(this.label, this.hint, this.field);

  final String label;
  final String hint;

  /// The field name in the API request.
  final String field;
}

/// Optional writing prompts (`REQ_F205`). Free-form is the default.
///
/// A prompt is shown as a hint in the empty journal, never inserted as
/// text: inserted text would count towards the word minimum and be sent
/// to the classifier as if the user had written it.
enum WritingTemplate {
  freeForm('Blank free-form', 'Just start writing. No prompt.', null),
  gratitude(
    'Gratitude',
    "Three things, big or small, you're thankful for.",
    'gratitude',
  ),
  selfReflection(
    'Self-reflection',
    'What went well today, and what was hard?',
    'self_reflection',
  ),
  brainDump(
    'Brain dump',
    'Empty everything on your mind, unfiltered.',
    'brain_dump',
  );

  const WritingTemplate(this.title, this.prompt, this.field);

  final String title;
  final String prompt;

  /// The `template_used` value sent to the API. Null for free-form.
  final String? field;
}

/// The journal must have at least this many words (`REQ_F204`). The
/// backend enforces the same rule and returns 422 below it.
const minimumJournalWords = 10;

/// Words in [text], counted the way the design's counter counts them:
/// runs of non-space characters.
int wordCount(String text) => RegExp(r'\S+').allMatches(text).length;

/// A completed check-in, ready to send to `POST /check-ins`.
class CheckInSubmission {
  CheckInSubmission({
    required Map<MoodDimension, int> ratings,
    required this.journalText,
    required this.template,
  }) : ratings = Map.unmodifiable(ratings),
       assert(
         MoodDimension.values.every(
           (d) => (ratings[d] ?? 0) >= 1 && ratings[d]! <= 5,
         ),
         'Every dimension needs a rating from 1 to 5',
       ),
       assert(
         wordCount(journalText) >= minimumJournalWords,
         'The journal needs at least $minimumJournalWords words',
       );

  final Map<MoodDimension, int> ratings;
  final String journalText;
  final WritingTemplate template;

  Map<String, Object?> toJson() => {
    for (final d in MoodDimension.values) d.field: ratings[d],
    'journal_text': journalText,
    'template_used': template.field,
  };
}
