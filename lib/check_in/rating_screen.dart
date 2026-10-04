import 'package:flutter/material.dart';

import '../data/check_in.dart';
import '../theme/theme.dart';
import '../widgets/common.dart';
import '../widgets/meadow_icon.dart';
import '../widgets/press_scale.dart';
import 'check_in_controller.dart';

/// Screen 6: the four-dimension mood rating, the first of two steps.
class RatingScreen extends StatelessWidget {
  const RatingScreen({
    super.key,
    required this.controller,
    required this.onClose,
  });

  final CheckInController controller;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: MeadowSpace.screen,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'New check-in',
                    style: MeadowText.subhead.copyWith(
                      color: MeadowColors.muted,
                    ),
                  ),
                  Transform.translate(
                    offset: const Offset(12, 0),
                    child: IconTarget(
                      icon: MeadowIcons.close,
                      label: 'Close check-in',
                      onTap: onClose,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Expanded(
                child: ListView(
                  children: [
                    const Text('How are you today?', style: MeadowText.title1),
                    const SizedBox(height: 4),
                    Text(
                      'There are no wrong answers. Go with your gut.',
                      style: MeadowText.callout.copyWith(
                        color: MeadowColors.muted,
                      ),
                    ),
                    const SizedBox(height: 18),
                    for (final dimension in MoodDimension.values) ...[
                      _DimensionCard(
                        dimension: dimension,
                        controller: controller,
                      ),
                      const SizedBox(height: MeadowSpace.stack),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 4),
              PrimaryButton(
                label: 'Next: write a little',
                onPressed: controller.ratingsComplete
                    ? controller.toJournal
                    : null,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DimensionCard extends StatelessWidget {
  const _DimensionCard({required this.dimension, required this.controller});

  final MoodDimension dimension;
  final CheckInController controller;

  @override
  Widget build(BuildContext context) {
    final selected = controller.rating(dimension);
    return MeadowCard(
      padding: const EdgeInsets.fromLTRB(18, 15, 18, 15),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Flexible(
                child: Text(dimension.label, style: MeadowText.headline),
              ),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  dimension.hint,
                  textAlign: TextAlign.end,
                  style: MeadowText.footnote.copyWith(
                    color: MeadowColors.muted,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              for (var value = 1; value <= 5; value++)
                _RatingCircle(
                  value: value,
                  selected: selected == value,
                  dimension: dimension,
                  onTap: () => controller.rate(dimension, value),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _RatingCircle extends StatelessWidget {
  const _RatingCircle({
    required this.value,
    required this.selected,
    required this.dimension,
    required this.onTap,
  });

  final int value;
  final bool selected;
  final MoodDimension dimension;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: selected,
      inMutuallyExclusiveGroup: true,
      label: '${dimension.label}, $value of 5',
      excludeSemantics: true,
      child: GestureDetector(
        onTap: onTap,
        child: PressScale(
          child: Container(
            width: MeadowSpace.minTapTarget,
            height: MeadowSpace.minTapTarget,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: selected ? MeadowColors.sage : MeadowColors.sand,
              border: selected ? null : Border.all(color: MeadowColors.border),
              // The one deliberate decoration on a repeated interaction:
              // the token sheet keeps the glow for the warmth it gives.
              boxShadow: selected
                  ? const [
                      BoxShadow(
                        color: MeadowColors.sageGlow,
                        blurRadius: 10,
                        offset: Offset(0, 3),
                      ),
                    ]
                  : null,
            ),
            child: Text(
              '$value',
              style: MeadowText.headline.copyWith(
                color: selected ? MeadowColors.surface : MeadowColors.muted,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
