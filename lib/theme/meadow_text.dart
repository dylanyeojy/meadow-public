import 'package:flutter/painting.dart';

import 'meadow_colors.dart';

/// The type scale: eleven Plus Jakarta Sans steps named after the iOS text
/// styles, plus Lora for anything read at length.
///
/// Sizes are logical pixels and letter spacing matches the design's CSS
/// pixels. Every style sets [MeadowColors.ink]; screens override the colour
/// where the role differs. Nothing is smaller than 12 except [caption2],
/// which is for navigation labels only. Specified in
/// `.claude/10-interface-design.md`, "Typography".
abstract final class MeadowText {
  static const sans = 'PlusJakartaSans';
  static const serif = 'Lora';

  /// 34 / 700. Auth and onboarding hero only.
  static const largeTitle = TextStyle(
    fontFamily: sans,
    fontSize: 34,
    fontWeight: FontWeight.w700,
    letterSpacing: -0.6,
    color: MeadowColors.ink,
  );

  /// 28 / 700. Every primary screen heading.
  static const title1 = TextStyle(
    fontFamily: sans,
    fontSize: 28,
    fontWeight: FontWeight.w700,
    letterSpacing: -0.4,
    height: 1.2,
    color: MeadowColors.ink,
  );

  /// 22 / 700. Grouped section headings and the DASS-21 question.
  static const title2 = TextStyle(
    fontFamily: sans,
    fontSize: 22,
    fontWeight: FontWeight.w700,
    letterSpacing: -0.2,
    height: 1.3,
    color: MeadowColors.ink,
  );

  /// 20 / 700. Sheet and modal titles, hotline numbers, prominent card
  /// calls to action.
  static const title3 = TextStyle(
    fontFamily: sans,
    fontSize: 20,
    fontWeight: FontWeight.w700,
    color: MeadowColors.ink,
  );

  /// 17 / 700. Card titles and button labels.
  static const headline = TextStyle(
    fontFamily: sans,
    fontSize: 17,
    fontWeight: FontWeight.w700,
    color: MeadowColors.ink,
  );

  /// 17 / 400. Default text and list rows.
  static const body = TextStyle(
    fontFamily: sans,
    fontSize: 17,
    fontWeight: FontWeight.w400,
    height: 1.5,
    color: MeadowColors.ink,
  );

  /// 16 / 400. Info card copy and secondary prose.
  static const callout = TextStyle(
    fontFamily: sans,
    fontSize: 16,
    fontWeight: FontWeight.w400,
    height: 1.55,
    color: MeadowColors.ink,
  );

  /// 16 / 400. Text inside inputs, which the screens draw at 16 rather
  /// than at [body]'s 17.
  static const input = TextStyle(
    fontFamily: sans,
    fontSize: 16,
    fontWeight: FontWeight.w400,
    color: MeadowColors.ink,
  );

  /// 15 / 600. Field labels, card labels, secondary actions.
  static const subhead = TextStyle(
    fontFamily: sans,
    fontSize: 15,
    fontWeight: FontWeight.w600,
    color: MeadowColors.ink,
  );

  /// 13 / 400. Word counts, timestamps, hotline hours.
  static const footnote = TextStyle(
    fontFamily: sans,
    fontSize: 13,
    fontWeight: FontWeight.w400,
    color: MeadowColors.ink,
  );

  /// 12 / 600. Badges and uppercase tags.
  static const caption = TextStyle(
    fontFamily: sans,
    fontSize: 12,
    fontWeight: FontWeight.w600,
    color: MeadowColors.ink,
  );

  /// 11 / 600. Bottom navigation labels only.
  static const caption2 = TextStyle(
    fontFamily: sans,
    fontSize: 11,
    fontWeight: FontWeight.w600,
    letterSpacing: 0.1,
    color: MeadowColors.ink,
  );

  // Lora. Reserved for the user's journal, AI responses, the crisis
  // message, and quotes: the one visual cue separating written reflection
  // from interface furniture.

  /// Lora 17, line height 1.65. Journal text, AI responses, the crisis
  /// message.
  static const reading = TextStyle(
    fontFamily: serif,
    fontSize: 17,
    fontWeight: FontWeight.w400,
    height: 1.65,
    color: MeadowColors.ink,
  );

  /// Lora italic 17. The quote of the day.
  static const quote = TextStyle(
    fontFamily: serif,
    fontSize: 17,
    fontWeight: FontWeight.w400,
    fontStyle: FontStyle.italic,
    height: 1.55,
    color: MeadowColors.ink,
  );

  /// Lora italic 15. Quotes listed in Reminders settings.
  static const quoteSmall = TextStyle(
    fontFamily: serif,
    fontSize: 15,
    fontWeight: FontWeight.w400,
    fontStyle: FontStyle.italic,
    color: MeadowColors.ink,
  );

  /// Every style by name, for tests and the theme gallery.
  static const Map<String, TextStyle> all = {
    'largeTitle': largeTitle,
    'title1': title1,
    'title2': title2,
    'title3': title3,
    'headline': headline,
    'body': body,
    'callout': callout,
    'input': input,
    'subhead': subhead,
    'footnote': footnote,
    'caption': caption,
    'caption2': caption2,
    'reading': reading,
    'quote': quote,
    'quoteSmall': quoteSmall,
  };
}
