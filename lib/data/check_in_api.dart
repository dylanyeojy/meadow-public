import 'check_in.dart';

/// The backend's check-in endpoints, as the app sees them.
///
/// The app talks to this interface and never to a concrete client, so the
/// fake used during development and the real HTTP client are swapped in
/// one place. Contract: `.claude/09-api-contracts.md`.
abstract interface class CheckInApi {
  /// `POST /check-ins`. Runs the whole pipeline on the backend and returns
  /// which screen to show. The entry is saved whatever the outcome
  /// (`REQ_F309`).
  Future<CheckInResult> submit(CheckInSubmission submission);
}

/// Which response screen to draw. The server decides; the client renders
/// and infers nothing. It is a rendering instruction, never a
/// classification label.
enum DisplayKind {
  /// Screen 10.
  response('response'),

  /// Screen 11, heightened caution.
  responseGentle('response_gentle'),

  /// Screen 15 with a body, screen 16 without.
  crisis('crisis'),

  /// Screen 12, `REQ_F311`.
  classificationUnavailable('classification_unavailable'),

  /// Screen 12, `REQ_F310` on the standard path.
  generationFailed('generation_failed'),

  /// Screen 14, `REQ_F310` on the heightened path.
  supportiveFallback('supportive_fallback'),

  /// Screen 13, the non-crisis keyless branch.
  noApiKey('no_api_key');

  const DisplayKind(this.wire);

  /// The value in the API's `display.kind`.
  final String wire;

  static DisplayKind fromWire(String value) => values.firstWhere(
    (k) => k.wire == value,
    orElse: () => throw FormatException('Unknown display kind: $value'),
  );
}

/// A crisis hotline. Fixed content, never generated (`REQ_F404`).
class Hotline {
  const Hotline({
    required this.name,
    required this.number,
    required this.hours,
  });

  final String name;
  final String number;
  final String hours;

  factory Hotline.fromJson(Map<String, Object?> json) => Hotline(
    name: json['name']! as String,
    number: json['number']! as String,
    hours: (json['hours'] as String?) ?? '24 hours',
  );
}

/// What the check-in response screens render.
class Display {
  const Display({
    required this.kind,
    this.body,
    this.hotlines = const [],
    this.retryable = false,
  });

  final DisplayKind kind;

  /// The AI response, or null when none was written.
  final String? body;

  /// Present on the crisis path only, exactly two (`REQ_F403`).
  final List<Hotline> hotlines;

  /// True when no response exists, so a retry is offered (`REQ_F312`).
  final bool retryable;

  factory Display.fromJson(Map<String, Object?> json) => Display(
    kind: DisplayKind.fromWire(json['kind']! as String),
    body: json['body'] as String?,
    hotlines: [
      for (final h in (json['hotlines'] as List<Object?>?) ?? const [])
        Hotline.fromJson(h! as Map<String, Object?>),
    ],
    retryable: (json['retryable'] as bool?) ?? false,
  );
}

/// The body of a 200 from `POST /check-ins`.
class CheckInResult {
  const CheckInResult({required this.checkInId, required this.display});

  final String checkInId;
  final Display display;

  factory CheckInResult.fromJson(Map<String, Object?> json) => CheckInResult(
    checkInId: json['check_in_id']! as String,
    display: Display.fromJson(json['display']! as Map<String, Object?>),
  );
}
