import 'package:flutter/material.dart';

import '../theme/theme.dart';
import '../widgets/meadow_icon.dart';
import '../widgets/press_scale.dart';

/// The five-item bottom navigation: four destinations and one action.
///
/// Check in sits in the middle and is not a tab. It opens the check-in flow
/// over everything, so it never takes an active state, and its label is
/// always in the action colour. Specified in
/// `.claude/10-interface-design.md`, "Bottom navigation".
class MeadowNavBar extends StatelessWidget {
  const MeadowNavBar({
    super.key,
    required this.currentIndex,
    required this.onSelect,
    required this.onCheckIn,
  });

  /// The active destination: 0 Home, 1 Calendar, 2 Stats, 3 More.
  final int currentIndex;
  final ValueChanged<int> onSelect;
  final VoidCallback onCheckIn;

  @override
  Widget build(BuildContext context) {
    Widget tab(int index, MeadowIcons icon, String label) => _Destination(
      icon: icon,
      label: label,
      active: currentIndex == index,
      onTap: () => onSelect(index),
    );

    return DecoratedBox(
      decoration: const BoxDecoration(
        color: MeadowColors.surface,
        border: Border(top: BorderSide(color: MeadowColors.border)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 9, 20, 10),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              tab(0, MeadowIcons.navHome, 'Home'),
              tab(1, MeadowIcons.navCalendar, 'Calendar'),
              _CheckInAction(onTap: onCheckIn),
              tab(2, MeadowIcons.navStats, 'Stats'),
              tab(3, MeadowIcons.navMore, 'More'),
            ],
          ),
        ),
      ),
    );
  }
}

class _Destination extends StatelessWidget {
  const _Destination({
    required this.icon,
    required this.label,
    required this.active,
    required this.onTap,
  });

  final MeadowIcons icon;
  final String label;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    // Inactive items use `muted`, not the design's lighter grey, so the
    // labels pass contrast (decision 24).
    final colour = active ? MeadowColors.sage : MeadowColors.muted;
    return Expanded(
      child: Semantics(
        button: true,
        selected: active,
        label: label,
        excludeSemantics: true,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              minHeight: MeadowSpace.minTapTarget,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                MeadowIcon(icon, color: colour),
                const SizedBox(height: 4),
                Text(
                  label,
                  style: MeadowText.caption2.copyWith(
                    color: colour,
                    fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _CheckInAction extends StatelessWidget {
  const _CheckInAction({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Semantics(
        button: true,
        label: 'Check in',
        excludeSemantics: true,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: PressScale(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 42,
                  height: 42,
                  alignment: Alignment.center,
                  decoration: const BoxDecoration(
                    color: MeadowColors.sage,
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: MeadowColors.sageGlow,
                        blurRadius: 12,
                        offset: Offset(0, 4),
                      ),
                    ],
                  ),
                  child: const MeadowIcon(
                    MeadowIcons.plus,
                    color: MeadowColors.surface,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  'Check in',
                  style: MeadowText.caption2.copyWith(
                    color: MeadowColors.sage,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
