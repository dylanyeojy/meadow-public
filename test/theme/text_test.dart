import 'package:flutter/painting.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meadow/theme/theme.dart';

/// The type scale must match the specification. Specified in
/// `.claude/10-interface-design.md`, "Typography".
void main() {
  // (style, family, size, weight)
  const scale = <String, (String, double, FontWeight)>{
    'largeTitle': (MeadowText.sans, 34, FontWeight.w700),
    'title1': (MeadowText.sans, 28, FontWeight.w700),
    'title2': (MeadowText.sans, 22, FontWeight.w700),
    'title3': (MeadowText.sans, 20, FontWeight.w700),
    'headline': (MeadowText.sans, 17, FontWeight.w700),
    'body': (MeadowText.sans, 17, FontWeight.w400),
    'callout': (MeadowText.sans, 16, FontWeight.w400),
    'input': (MeadowText.sans, 16, FontWeight.w400),
    'subhead': (MeadowText.sans, 15, FontWeight.w600),
    'footnote': (MeadowText.sans, 13, FontWeight.w400),
    'caption': (MeadowText.sans, 12, FontWeight.w600),
    'caption2': (MeadowText.sans, 11, FontWeight.w600),
    'reading': (MeadowText.serif, 17, FontWeight.w400),
    'quote': (MeadowText.serif, 17, FontWeight.w400),
    'quoteSmall': (MeadowText.serif, 15, FontWeight.w400),
  };

  test('every specified style exists, and no others', () {
    expect(MeadowText.all.keys.toSet(), scale.keys.toSet());
  });

  for (final MapEntry(key: name, value: (family, size, weight))
      in scale.entries) {
    test(name, () {
      final style = MeadowText.all[name]!;
      expect(style.fontFamily, family);
      expect(style.fontSize, size);
      expect(style.fontWeight, weight);
    });
  }

  test('nothing is smaller than 12 except the navigation labels', () {
    for (final MapEntry(key: name, value: style) in MeadowText.all.entries) {
      if (name == 'caption2') continue;
      expect(style.fontSize, greaterThanOrEqualTo(12), reason: name);
    }
  });

  test('body text is 17, the size the design reads at', () {
    expect(MeadowText.body.fontSize, 17);
    expect(MeadowText.reading.fontSize, 17);
  });

  test('Lora is used only at weight 400, the bundled file\'s default', () {
    // Lora ships as Google's unmodified variable font, whose default
    // instance is 400. Any other weight would need a FontVariation.
    for (final style in MeadowText.all.values) {
      if (style.fontFamily == MeadowText.serif) {
        expect(style.fontWeight, FontWeight.w400);
      }
    }
  });

  test('quotes are the only italic styles', () {
    for (final MapEntry(key: name, value: style) in MeadowText.all.entries) {
      expect(
        style.fontStyle == FontStyle.italic,
        name.startsWith('quote'),
        reason: name,
      );
    }
  });
}
