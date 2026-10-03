import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

/// Colours come only from `lib/theme/meadow_colors.dart`. A colour written
/// anywhere else is how a palette quietly grows near-duplicates again, so
/// this fails on any colour literal outside that file.
///
/// `Colors.transparent` is allowed: it is the absence of a colour.
void main() {
  test('no colour literals outside the palette file', () {
    final literal = RegExp(
      r'\bColor\(\s*0x|\bColor\.from(ARGB|RGBO)\(|\bColors\.(?!transparent\b)\w+',
    );
    final offenders = <String>[];

    for (final entity in Directory('lib').listSync(recursive: true)) {
      if (entity is! File || !entity.path.endsWith('.dart')) continue;
      final path = entity.path.replaceAll(r'\', '/');
      if (path.endsWith('lib/theme/meadow_colors.dart')) continue;

      final lines = entity.readAsLinesSync();
      for (var i = 0; i < lines.length; i++) {
        final code = lines[i].split('//').first;
        if (literal.hasMatch(code)) {
          offenders.add('$path:${i + 1}: ${lines[i].trim()}');
        }
      }
    }

    expect(offenders, isEmpty, reason: offenders.join('\n'));
  });
}
