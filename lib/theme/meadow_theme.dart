import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'meadow_colors.dart';
import 'meadow_motion.dart';
import 'meadow_shape.dart';
import 'meadow_text.dart';

/// Builds Meadow's [ThemeData] from the tokens, so standard Material widgets
/// pick up the right colours, type, and shapes without per-widget styling.
///
/// There is one theme and no dark mode. The crisis screens' dark field is
/// local to those two screens, not a theme.
abstract final class MeadowTheme {
  static ThemeData build() {
    const scheme = ColorScheme(
      brightness: Brightness.light,
      primary: MeadowColors.sage,
      onPrimary: MeadowColors.surface,
      primaryContainer: MeadowColors.sageFill,
      onPrimaryContainer: MeadowColors.forest,
      secondary: MeadowColors.ochre,
      onSecondary: MeadowColors.surface,
      secondaryContainer: MeadowColors.ochreFill,
      onSecondaryContainer: MeadowColors.ochreInk,
      // There is no semantic red in Meadow. Material's error slot, used by
      // form validation, takes the destructive clay instead.
      error: MeadowColors.clay,
      onError: MeadowColors.surface,
      errorContainer: MeadowColors.clayFill,
      onErrorContainer: MeadowColors.clay,
      surface: MeadowColors.surface,
      onSurface: MeadowColors.ink,
      onSurfaceVariant: MeadowColors.muted,
      outline: MeadowColors.border,
      outlineVariant: MeadowColors.border,
      scrim: MeadowColors.scrim,
      shadow: MeadowColors.ink,
      surfaceTint: Colors.transparent,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: MeadowColors.sand,
      canvasColor: MeadowColors.sand,
      fontFamily: MeadowText.sans,
      textTheme: _textTheme,
      // Press feedback is a scale, not an ink ripple: motion is a closed
      // list and ripples are not on it.
      splashFactory: NoSplash.splashFactory,
      highlightColor: Colors.transparent,
      splashColor: Colors.transparent,
      materialTapTargetSize: MaterialTapTargetSize.padded,
      filledButtonTheme: FilledButtonThemeData(style: MeadowButtons.primary),
      textButtonTheme: TextButtonThemeData(style: MeadowButtons.secondary),
      inputDecorationTheme: _inputs,
      switchTheme: _switches,
      dividerTheme: const DividerThemeData(
        color: MeadowColors.border,
        thickness: 1,
        space: 1,
      ),
      dialogTheme: const DialogThemeData(
        backgroundColor: MeadowColors.surface,
        surfaceTintColor: Colors.transparent,
        barrierColor: MeadowColors.scrim,
        shape: RoundedRectangleBorder(borderRadius: MeadowRadius.cardAll),
        titleTextStyle: MeadowText.title3,
        contentTextStyle: MeadowText.body,
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: MeadowColors.surface,
        surfaceTintColor: Colors.transparent,
        modalBarrierColor: MeadowColors.scrim,
        shape: RoundedRectangleBorder(borderRadius: MeadowRadius.sheetTop),
        showDragHandle: true,
        dragHandleColor: MeadowColors.border,
        dragHandleSize: Size(38, 5),
      ),
      progressIndicatorTheme: const ProgressIndicatorThemeData(
        color: MeadowColors.sage,
        linearTrackColor: MeadowColors.subtle,
      ),
    );
  }

  /// Maps Meadow's named styles onto Material's slots, for widgets that
  /// read the theme. Screens should use [MeadowText] directly.
  static const _textTheme = TextTheme(
    displayLarge: MeadowText.largeTitle,
    headlineLarge: MeadowText.title1,
    headlineMedium: MeadowText.title2,
    headlineSmall: MeadowText.title3,
    titleLarge: MeadowText.title3,
    titleMedium: MeadowText.headline,
    titleSmall: MeadowText.subhead,
    bodyLarge: MeadowText.body,
    bodyMedium: MeadowText.callout,
    bodySmall: MeadowText.footnote,
    labelLarge: MeadowText.headline,
    labelMedium: MeadowText.caption,
    labelSmall: MeadowText.caption2,
  );

  static const _outline = OutlineInputBorder(
    borderRadius: MeadowRadius.controlAll,
    borderSide: BorderSide(color: MeadowColors.border),
  );

  static final _inputs = InputDecorationThemeData(
    filled: true,
    fillColor: MeadowColors.surface,
    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
    hintStyle: MeadowText.input.copyWith(color: MeadowColors.muted),
    labelStyle: MeadowText.subhead.copyWith(color: MeadowColors.muted),
    border: _outline,
    enabledBorder: _outline,
    disabledBorder: _outline,
    focusedBorder: _outline.copyWith(
      borderSide: const BorderSide(color: MeadowColors.sage),
    ),
    errorBorder: _outline.copyWith(
      borderSide: const BorderSide(color: MeadowColors.clay),
    ),
    focusedErrorBorder: _outline.copyWith(
      borderSide: const BorderSide(color: MeadowColors.clay),
    ),
    errorStyle: MeadowText.footnote.copyWith(color: MeadowColors.clay),
  );

  static final _switches = SwitchThemeData(
    thumbColor: const WidgetStatePropertyAll(MeadowColors.surface),
    trackColor: WidgetStateProperty.resolveWith(
      (states) => states.contains(WidgetState.selected)
          ? MeadowColors.sage
          : MeadowColors.iconMuted,
    ),
    trackOutlineColor: const WidgetStatePropertyAll(Colors.transparent),
  );

  /// Registers the bundled fonts' licences, so they appear on the app's
  /// licences page. The SIL Open Font License asks that its text ship with
  /// the fonts. Call once, before [runApp].
  static void registerFontLicences() {
    LicenseRegistry.addLicense(() async* {
      for (final (family, asset) in const [
        ('Plus Jakarta Sans', 'assets/fonts/OFL-PlusJakartaSans.txt'),
        ('Lora', 'assets/fonts/OFL-Lora.txt'),
      ]) {
        yield LicenseEntryWithLineBreaks([
          family,
        ], await rootBundle.loadString(asset));
      }
    });
  }
}

/// Button styles. [primary] is the theme default for [FilledButton]; the
/// others are applied where the screen calls for them.
abstract final class MeadowButtons {
  static ButtonStyle _filled(Color fill) => FilledButton.styleFrom(
    backgroundColor: fill,
    foregroundColor: MeadowColors.surface,
    disabledBackgroundColor: MeadowColors.disabledFill,
    disabledForegroundColor: MeadowColors.disabledInk,
    textStyle: MeadowText.headline,
    minimumSize: const Size.fromHeight(MeadowSpace.minTapTarget + 12),
    padding: const EdgeInsets.symmetric(
      vertical: MeadowSpace.buttonVertical,
      horizontal: MeadowSpace.card,
    ),
    shape: const RoundedRectangleBorder(borderRadius: MeadowRadius.controlAll),
    elevation: 0,
    animationDuration: MeadowMotion.pressDuration,
  );

  /// The primary action on every standard screen.
  static final primary = _filled(MeadowColors.sage);

  /// The primary action on heightened-caution screens, 11 and 14.
  static final caution = _filled(MeadowColors.ochre);

  /// Confirming a destructive action, such as deleting the account.
  static final destructive = _filled(MeadowColors.clay);

  /// Text-only actions beneath a primary button, such as "Back to home".
  static final secondary = TextButton.styleFrom(
    foregroundColor: MeadowColors.muted,
    textStyle: MeadowText.subhead,
    minimumSize: const Size(MeadowSpace.minTapTarget, MeadowSpace.minTapTarget),
    padding: const EdgeInsets.all(14),
    shape: const RoundedRectangleBorder(borderRadius: MeadowRadius.controlAll),
  );

  /// The crisis screens' exit: visible, but never competing with the
  /// hotline cards.
  static final crisisGhost = FilledButton.styleFrom(
    backgroundColor: MeadowColors.crisisGhostFill,
    foregroundColor: MeadowColors.crisisHeading,
    textStyle: MeadowText.headline,
    minimumSize: const Size.fromHeight(MeadowSpace.minTapTarget + 12),
    padding: const EdgeInsets.symmetric(vertical: MeadowSpace.buttonVertical),
    shape: const RoundedRectangleBorder(
      borderRadius: MeadowRadius.controlAll,
      side: BorderSide(color: MeadowColors.crisisGhostBorder, width: 1.5),
    ),
    elevation: 0,
  );
}
