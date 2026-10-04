import 'package:flutter/material.dart';

import '../data/check_in.dart';
import '../theme/theme.dart';
import '../widgets/common.dart';
import '../widgets/press_scale.dart';

/// Screen 8: the template picker, as a bottom sheet over the journal.
/// Returns the chosen template, or null if dismissed.
Future<WritingTemplate?> showTemplateSheet(
  BuildContext context, {
  required WritingTemplate current,
}) {
  return showModalBottomSheet<WritingTemplate>(
    context: context,
    isScrollControlled: true,
    // The fourth permitted motion: in and out along the same path.
    sheetAnimationStyle: AnimationStyle(
      duration: MeadowMotion.sheetDuration,
      reverseDuration: MeadowMotion.sheetDuration,
      curve: MeadowMotion.easeDrawer,
      reverseCurve: MeadowMotion.easeDrawer,
    ),
    builder: (context) => _TemplateSheet(initial: current),
  );
}

class _TemplateSheet extends StatefulWidget {
  const _TemplateSheet({required this.initial});

  final WritingTemplate initial;

  @override
  State<_TemplateSheet> createState() => _TemplateSheetState();
}

class _TemplateSheetState extends State<_TemplateSheet> {
  late WritingTemplate _selected = widget.initial;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(
          MeadowSpace.screenSide,
          0,
          MeadowSpace.screenSide,
          16,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Scrolls when there is not room, such as at a large system
            // text size, while the button stays in reach.
            Flexible(
              child: SingleChildScrollView(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text('Choose a prompt', style: MeadowText.title3),
                    const SizedBox(height: 2),
                    Text(
                      'Or keep it free-form, which is the default.',
                      style: MeadowText.callout.copyWith(
                        color: MeadowColors.muted,
                      ),
                    ),
                    const SizedBox(height: 16),
                    for (final template in WritingTemplate.values) ...[
                      _Option(
                        template: template,
                        selected: template == _selected,
                        onTap: () => setState(() => _selected = template),
                      ),
                      const SizedBox(height: MeadowSpace.stackTight),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 6),
            PrimaryButton(
              label: 'Use this prompt',
              onPressed: () => Navigator.of(context).pop(_selected),
            ),
          ],
        ),
      ),
    );
  }
}

class _Option extends StatelessWidget {
  const _Option({
    required this.template,
    required this.selected,
    required this.onTap,
  });

  final WritingTemplate template;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: selected,
      inMutuallyExclusiveGroup: true,
      child: GestureDetector(
        onTap: onTap,
        child: PressScale(
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
            decoration: BoxDecoration(
              color: selected ? MeadowColors.sageFill : MeadowColors.sand,
              borderRadius: MeadowRadius.controlAll,
              border: Border.all(
                color: selected ? MeadowColors.sage : MeadowColors.border,
                width: selected ? 1.5 : 1,
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  template.title,
                  style: MeadowText.headline.copyWith(
                    color: selected ? MeadowColors.forest : MeadowColors.ink,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  template.prompt,
                  style: MeadowText.footnote.copyWith(
                    color: selected ? MeadowColors.sage : MeadowColors.muted,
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
