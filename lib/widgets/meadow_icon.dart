import 'package:flutter/widgets.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../theme/theme.dart';

/// Every icon in the app, drawn from the design. See `assets/README.md`.
enum MeadowIcons {
  assessment,
  bell,
  bookmark,
  check,
  chevronLeft,
  chevronRight,
  close,
  cloudOff,
  delete,
  edit,
  eye,
  eyeOff,
  heart,
  info,
  key,
  logo,
  memory,
  navCalendar,
  navHome,
  navMore,
  navStats,
  notice,
  phone,
  plus,
  refresh,
  restore,
  template,
  trash;

  /// The asset path, from the enum name in snake case.
  String get asset {
    final file = name.replaceAllMapped(
      RegExp('[A-Z]'),
      (m) => '_${m[0]!.toLowerCase()}',
    );
    return 'assets/icons/$file.svg';
  }
}

/// An icon tinted from the palette. Icons carry no colour of their own.
class MeadowIcon extends StatelessWidget {
  const MeadowIcon(
    this.icon, {
    super.key,
    this.size = 24,
    this.color = MeadowColors.ink,
    this.semanticLabel,
  });

  final MeadowIcons icon;
  final double size;
  final Color color;

  /// Read by screen readers. Leave null for decorative icons beside text
  /// that already says what they mean.
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    return SvgPicture.asset(
      icon.asset,
      width: size,
      height: size,
      colorFilter: ColorFilter.mode(color, BlendMode.srcIn),
      semanticsLabel: semanticLabel,
      excludeFromSemantics: semanticLabel == null,
    );
  }
}
