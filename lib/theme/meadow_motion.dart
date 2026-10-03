import 'package:flutter/widgets.dart';

/// Motion is a closed list. Four permitted motions plus the holding screen;
/// anything not here does not animate. That is deliberate for an app opened
/// when someone may already be dysregulated.
///
/// Never ease-in on interface motion, never scale from zero, never longer
/// than 300ms without a reason. Under reduced motion, keep the fade and drop
/// the movement. Specified in `.claude/10-interface-design.md`, "Motion".
abstract final class MeadowMotion {
  // Curves.

  /// Press feedback, the toggle knob, the crisis entry.
  static const easeOut = Cubic(0.23, 1, 0.32, 1);

  static const easeInOut = Cubic(0.77, 0, 0.175, 1);

  /// Bottom sheets.
  static const easeDrawer = Cubic(0.32, 0.72, 0, 1);

  // 1. Press, on anything tappable.

  static const pressDuration = Duration(milliseconds: 140);
  static const double pressScale = 0.97;

  /// List rows press more subtly, since they are larger.
  static const double rowPressScale = 0.99;

  // 2. Toggle knob.

  static const toggleDuration = Duration(milliseconds: 160);
  static const double toggleTravel = 21;

  // 3. Crisis screen entry: rise and fade, staggered.

  static const crisisEntryDuration = Duration(milliseconds: 260);
  static const crisisEntryStagger = Duration(milliseconds: 60);
  static const double crisisEntryRise = 10;

  // 4. Bottom sheet.

  static const sheetDuration = Duration(milliseconds: 300);

  // The holding screen, the one standing exception. It paces the wait
  // rather than measuring it.

  static const breatheDuration = Duration(seconds: 3);
  static const double breatheScale = 1.09;
  static const breatheDelays = [
    Duration.zero,
    Duration(milliseconds: 400),
    Duration(milliseconds: 800),
  ];

  static const dotDuration = Duration(milliseconds: 1400);
  static const dotDelays = [
    Duration.zero,
    Duration(milliseconds: 200),
    Duration(milliseconds: 400),
  ];

  /// Whether the user has asked the system for reduced motion. When true,
  /// keep fades and drop movement and scaling.
  static bool reduced(BuildContext context) =>
      MediaQuery.disableAnimationsOf(context);
}
