import 'package:flutter/painting.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meadow/theme/theme.dart';

/// Every colour pairing the screens use, checked against WCAG 2.2 AA.
///
/// Text needs 4.5:1 against its background (success criterion 1.4.3).
/// Icons, chart lines, and the visual state of controls need 3:1 (1.4.11).
/// A palette change that breaks any pairing fails here. Specified in
/// `.claude/10-interface-design.md`, decision 24.
void main() {
  const text = 4.5;
  const graphic = 3.0;

  // (what, foreground, background, minimum)
  final pairs = <(String, Color, Color, double)>[
    // Neutral text.
    ('Primary text on the page', MeadowColors.ink, MeadowColors.sand, text),
    ('Primary text on a card', MeadowColors.ink, MeadowColors.surface, text),
    ('Secondary text on the page', MeadowColors.muted, MeadowColors.sand, text),
    (
      'Secondary text on a card',
      MeadowColors.muted,
      MeadowColors.surface,
      text,
    ),
    (
      'Secondary text on a muted surface',
      MeadowColors.muted,
      MeadowColors.subtle,
      text,
    ),
    (
      'Secondary text on a sage panel',
      MeadowColors.muted,
      MeadowColors.sageFill,
      text,
    ),
    ('Title on a muted surface', MeadowColors.ink, MeadowColors.subtle, text),
    (
      'Inactive navigation label',
      MeadowColors.muted,
      MeadowColors.surface,
      text,
    ),
    ('Future day number', MeadowColors.muted, MeadowColors.sand, text),
    ('Unselected rating digit', MeadowColors.muted, MeadowColors.sand, text),

    // Sage.
    ('Link text on the page', MeadowColors.sage, MeadowColors.sand, text),
    ('Link text on a card', MeadowColors.sage, MeadowColors.surface, text),
    ('Primary button label', MeadowColors.surface, MeadowColors.sage, text),
    ('Selected chip text', MeadowColors.forest, MeadowColors.sageFill, text),
    ('Eyebrow on a sage panel', MeadowColors.sage, MeadowColors.sageFill, text),
    (
      'Hotline number on its card',
      MeadowColors.sage,
      MeadowColors.surface,
      text,
    ),

    // Ochre.
    ('Caution button label', MeadowColors.surface, MeadowColors.ochre, text),
    ('Caution text on the page', MeadowColors.ochre, MeadowColors.sand, text),
    ('Support chip text', MeadowColors.ochreInk, MeadowColors.ochreFill, text),

    // Clay.
    (
      'Destructive text on the page',
      MeadowColors.clay,
      MeadowColors.sand,
      text,
    ),
    (
      'Destructive text on a card',
      MeadowColors.clay,
      MeadowColors.surface,
      text,
    ),
    ('Destructive button label', MeadowColors.surface, MeadowColors.clay, text),

    // The crisis field.
    (
      'Crisis heading',
      MeadowColors.crisisHeading,
      MeadowColors.crisisField,
      text,
    ),
    ('Crisis message', MeadowColors.crisisBody, MeadowColors.crisisField, text),
    (
      'The 999 line',
      MeadowColors.crisisTertiary,
      MeadowColors.crisisField,
      text,
    ),

    // Graphics.
    ('Icon on the page', MeadowColors.iconMuted, MeadowColors.sand, graphic),
    ('Icon on a card', MeadowColors.iconMuted, MeadowColors.surface, graphic),
    ('Toggle, off', MeadowColors.iconMuted, MeadowColors.surface, graphic),
    ('Toggle, on', MeadowColors.sage, MeadowColors.surface, graphic),
    ('Inactive page dot', MeadowColors.iconMuted, MeadowColors.sand, graphic),
    ('Input focus border', MeadowColors.sage, MeadowColors.surface, graphic),
    (
      'Mood series line',
      MeadowColors.moodSeries,
      MeadowColors.surface,
      graphic,
    ),
    (
      'Sleep series line',
      MeadowColors.sleepSeries,
      MeadowColors.surface,
      graphic,
    ),
    (
      'Anxiety series line',
      MeadowColors.anxietySeries,
      MeadowColors.surface,
      graphic,
    ),
    (
      'Social series line',
      MeadowColors.socialSeries,
      MeadowColors.surface,
      graphic,
    ),
    (
      'Crisis icon on its tile',
      MeadowColors.crisisBody,
      MeadowColors.crisisField,
      graphic,
    ),
    (
      'Today ring on mood 5',
      MeadowColors.forest,
      MeadowColors.mood(5),
      graphic,
    ),
  ];

  // Calendar day numbers sit on every step of the mood scale.
  for (var rating = 1; rating <= 5; rating++) {
    pairs.add((
      'Day number on mood $rating',
      MeadowColors.ink,
      MeadowColors.mood(rating),
      text,
    ));
  }

  for (final (what, foreground, background, minimum) in pairs) {
    test(what, () {
      final ratio = contrast(foreground, background);
      expect(
        ratio,
        greaterThanOrEqualTo(minimum),
        reason: '$what is ${ratio.toStringAsFixed(2)}:1, needs $minimum:1',
      );
    });
  }
}

/// The WCAG contrast ratio between two opaque colours, from 1 to 21.
double contrast(Color a, Color b) {
  final la = a.computeLuminance();
  final lb = b.computeLuminance();
  final (hi, lo) = la > lb ? (la, lb) : (lb, la);
  return (hi + 0.05) / (lo + 0.05);
}
