import 'package:flutter/painting.dart';

/// Corner radii: five steps. Specified in `.claude/10-interface-design.md`,
/// "Shape".
abstract final class MeadowRadius {
  /// Cards, sheets, modals, info sheets.
  static const double card = 20;

  /// Buttons, inputs, chips, icon tiles.
  static const double control = 16;

  /// Small icon squares, nested tabs, inline confirmation buttons, calendar
  /// cells.
  static const double small = 12;

  /// Checkboxes only.
  static const double checkbox = 8;

  /// Pills, badges, avatars, rating circles.
  static const double pill = 999;

  static const cardAll = BorderRadius.all(Radius.circular(card));
  static const controlAll = BorderRadius.all(Radius.circular(control));
  static const smallAll = BorderRadius.all(Radius.circular(small));
  static const checkboxAll = BorderRadius.all(Radius.circular(checkbox));
  static const pillAll = BorderRadius.all(Radius.circular(pill));

  /// Bottom sheets: rounded on the top corners only.
  static const sheetTop = BorderRadius.vertical(top: Radius.circular(card));
}

/// Spacing, in logical pixels. Specified in
/// `.claude/10-interface-design.md`, "Space".
abstract final class MeadowSpace {
  /// Side padding on every screen.
  static const double screenSide = 22;

  /// Top padding, inside the system safe area. The design's 60px on the
  /// iPhone mockup includes its 48px status bar; on Android the safe area
  /// clears the status bar, so 12 remains.
  static const double screenTop = 12;

  /// Bottom padding, inside the system safe area. The design's 34px is the
  /// iPhone home indicator allowance; on Android 16 remains.
  static const double screenBottom = 16;

  /// Padding inside a card.
  static const double card = 18;

  /// Padding inside a large card, such as an AI response.
  static const double cardLarge = 20;

  /// Vertical padding inside a button.
  static const double buttonVertical = 16;

  /// Gap between stacked cards.
  static const double stack = 12;

  /// Gap between tightly related stacked cards.
  static const double stackTight = 10;

  /// Minimum size of anything tappable, no exceptions.
  static const double minTapTarget = 44;

  /// List rows: the whole row is the tap target.
  static const double listRow = 66;

  /// Padding for a screen's content. Apply inside a [SafeArea].
  static const screen = EdgeInsets.fromLTRB(
    screenSide,
    screenTop,
    screenSide,
    screenBottom,
  );
}
