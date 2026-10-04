import 'package:flutter/material.dart';

import '../theme/theme.dart';
import 'meadow_icon.dart';
import 'press_scale.dart';

/// A full-width filled button with press feedback. Disabled when
/// [onPressed] is null.
class PrimaryButton extends StatelessWidget {
  const PrimaryButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.style,
  });

  final String label;
  final VoidCallback? onPressed;

  /// Defaults to [MeadowButtons.primary], from the theme.
  final ButtonStyle? style;

  @override
  Widget build(BuildContext context) {
    return PressScale(
      enabled: onPressed != null,
      child: SizedBox(
        width: double.infinity,
        child: FilledButton(
          onPressed: onPressed,
          style: style,
          child: Text(label),
        ),
      ),
    );
  }
}

/// A card: `surface`, a `border` outline, radius 20.
class MeadowCard extends StatelessWidget {
  const MeadowCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(MeadowSpace.card),
  });

  final Widget child;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: MeadowColors.surface,
        borderRadius: MeadowRadius.cardAll,
        border: Border.all(color: MeadowColors.border),
      ),
      child: child,
    );
  }
}

/// A text link in a screen's header row, such as "Back".
class HeaderLink extends StatelessWidget {
  const HeaderLink({super.key, required this.label, required this.onTap});

  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: ConstrainedBox(
          constraints: const BoxConstraints(
            minHeight: MeadowSpace.minTapTarget,
            minWidth: MeadowSpace.minTapTarget,
          ),
          child: Align(
            alignment: Alignment.centerLeft,
            widthFactor: 1,
            child: Text(
              label,
              style: MeadowText.headline.copyWith(color: MeadowColors.sage),
            ),
          ),
        ),
      ),
    );
  }
}

/// An icon-only button with a 44px target around a smaller glyph, such as
/// a close cross.
class IconTarget extends StatelessWidget {
  const IconTarget({
    super.key,
    required this.icon,
    required this.label,
    required this.onTap,
    this.size = 20,
    this.color = MeadowColors.iconMuted,
  });

  final MeadowIcons icon;

  /// Read by screen readers, since there is no visible text.
  final String label;
  final VoidCallback onTap;
  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: label,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: SizedBox.square(
          dimension: MeadowSpace.minTapTarget,
          child: Center(
            child: MeadowIcon(icon, size: size, color: color),
          ),
        ),
      ),
    );
  }
}
