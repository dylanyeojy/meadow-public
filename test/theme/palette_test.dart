import 'package:flutter/painting.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meadow/theme/theme.dart';

/// The palette must match the specification exactly, contain no
/// duplicates, and be the only source of every role's colour.
/// Specified in `.claude/10-interface-design.md`, "Colour".
void main() {
  // The table in the specification, transcribed. A change to the palette
  // means changing the spec and this table together.
  const spec = <String, int>{
    'neutral0': 0xFFFDFCF9,
    'neutral50': 0xFFF4F1EA,
    'neutral100': 0xFFE9E6DE,
    'neutral200': 0xFFD7D4CC,
    'neutral600': 0xFF89867F,
    'neutral700': 0xFF66635C,
    'neutral900': 0xFF33322E,
    'sage100': 0xFFD8ECDD,
    'sage200': 0xFFC0DDC8,
    'sage300': 0xFFACCCB5,
    'sage400': 0xFF96BCA1,
    'sage500': 0xFF81AC8E,
    'sage600': 0xFF659373,
    'sage700': 0xFF466E52,
    'sage800': 0xFF3A5A45,
    'sage900': 0xFF2E4636,
    'ochre100': 0xFFF8E3C5,
    'ochre200': 0xFFEDD0A4,
    'ochre600': 0xFFAA7D2E,
    'ochre700': 0xFF835B0B,
    'ochre900': 0xFF573D0C,
    'clay100': 0xFFFAE0D7,
    'clay600': 0xFFAD7764,
    'clay700': 0xFF845645,
    'blue600': 0xFF6C8AA5,
  };

  test('the palette has exactly the 25 specified colours, in order', () {
    expect(
      MeadowPalette.all.map((c) => c.toARGB32()).toList(),
      spec.values.toList(),
    );
  });

  test('no two palette colours are the same value', () {
    final values = MeadowPalette.all.map((c) => c.toARGB32()).toSet();
    expect(values.length, MeadowPalette.all.length);
  });

  test('the five values kept from the design are unchanged', () {
    expect(MeadowColors.surface.toARGB32(), 0xFFFDFCF9);
    expect(MeadowColors.sand.toARGB32(), 0xFFF4F1EA);
    expect(MeadowColors.ink.toARGB32(), 0xFF33322E);
    expect(MeadowColors.crisisField.toARGB32(), 0xFF3A5A45);
    expect(MeadowColors.forest.toARGB32(), 0xFF2E4636);
  });

  group('every role is a palette colour', () {
    const opaqueRoles = <String, Color>{
      'sand': MeadowColors.sand,
      'surface': MeadowColors.surface,
      'border': MeadowColors.border,
      'subtle': MeadowColors.subtle,
      'borderStrong': MeadowColors.borderStrong,
      'disabledFill': MeadowColors.disabledFill,
      'iconMuted': MeadowColors.iconMuted,
      'muted': MeadowColors.muted,
      'disabledInk': MeadowColors.disabledInk,
      'ink': MeadowColors.ink,
      'sage': MeadowColors.sage,
      'sageMark': MeadowColors.sageMark,
      'sageFill': MeadowColors.sageFill,
      'forest': MeadowColors.forest,
      'crisisField': MeadowColors.crisisField,
      'ochre': MeadowColors.ochre,
      'ochreMark': MeadowColors.ochreMark,
      'ochreFill': MeadowColors.ochreFill,
      'ochreBorder': MeadowColors.ochreBorder,
      'ochreInk': MeadowColors.ochreInk,
      'clay': MeadowColors.clay,
      'clayMark': MeadowColors.clayMark,
      'clayFill': MeadowColors.clayFill,
      'crisisHeading': MeadowColors.crisisHeading,
      'crisisBody': MeadowColors.crisisBody,
      'crisisTertiary': MeadowColors.crisisTertiary,
      'moodSeries': MeadowColors.moodSeries,
      'sleepSeries': MeadowColors.sleepSeries,
      'anxietySeries': MeadowColors.anxietySeries,
      'socialSeries': MeadowColors.socialSeries,
    };
    final palette = MeadowPalette.all.map((c) => c.toARGB32()).toSet();

    for (final MapEntry(key: name, value: colour) in opaqueRoles.entries) {
      test(name, () => expect(palette, contains(colour.toARGB32())));
    }

    for (var rating = 1; rating <= 5; rating++) {
      test('mood $rating', () {
        expect(palette, contains(MeadowColors.mood(rating).toARGB32()));
      });
    }
  });

  group('translucent roles are a palette colour at a stated opacity', () {
    // (role, base palette colour, opacity in the specification)
    final cases = <(String, Color, Color, double)>[
      ('crisisTile', MeadowColors.crisisTile, MeadowColors.surface, 0.14),
      (
        'crisisGhostFill',
        MeadowColors.crisisGhostFill,
        MeadowColors.surface,
        0.16,
      ),
      (
        'crisisGhostBorder',
        MeadowColors.crisisGhostBorder,
        MeadowColors.surface,
        0.55,
      ),
      ('scrim', MeadowColors.scrim, MeadowColors.forest, 0.40),
      ('sageGlow', MeadowColors.sageGlow, MeadowColors.sage, 0.35),
    ];
    for (final (name, role, base, opacity) in cases) {
      test(name, () {
        expect(role.withValues(alpha: 1).toARGB32(), base.toARGB32());
        expect(role.a, closeTo(opacity, 0.005));
      });
    }
  });

  test('the mood scale is five steps, getting darker as mood rises', () {
    expect(MeadowColors.moodScale, hasLength(5));
    for (var i = 1; i < 5; i++) {
      expect(
        MeadowColors.moodScale[i].computeLuminance(),
        lessThan(MeadowColors.moodScale[i - 1].computeLuminance()),
      );
    }
  });
}
