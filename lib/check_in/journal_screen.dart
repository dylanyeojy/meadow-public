import 'package:flutter/material.dart';

import '../data/check_in.dart';
import '../theme/theme.dart';
import '../widgets/common.dart';
import '../widgets/meadow_icon.dart';
import '../widgets/press_scale.dart';
import 'check_in_controller.dart';
import 'template_sheet.dart';

/// Screen 7: the journal entry, the second of two steps.
///
/// The word counter carries the 10-word minimum (decision 9): it reads
/// "4 / 10 words" while short, and Done stays disabled until the minimum
/// is met. The backend enforces the same rule.
class JournalScreen extends StatefulWidget {
  const JournalScreen({super.key, required this.controller});

  final CheckInController controller;

  @override
  State<JournalScreen> createState() => _JournalScreenState();
}

class _JournalScreenState extends State<JournalScreen> {
  late final _text = TextEditingController(text: widget.controller.journal);

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  Future<void> _chooseTemplate() async {
    final chosen = await showTemplateSheet(
      context,
      current: widget.controller.template,
    );
    if (chosen != null) widget.controller.template = chosen;
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final words = c.words;
    final enough = c.journalLongEnough;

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
                  HeaderLink(label: 'Back', onTap: c.backToRating),
                  Text(
                    'Step 2 of 2',
                    style: MeadowText.subhead.copyWith(
                      color: MeadowColors.muted,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              const Text("What's on your mind?", style: MeadowText.title1),
              const SizedBox(height: 4),
              Text(
                'Write freely. This is just for you.',
                style: MeadowText.callout.copyWith(color: MeadowColors.muted),
              ),
              const SizedBox(height: 16),
              Expanded(
                child: MeadowCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _text,
                          onChanged: (value) => c.journal = value,
                          expands: true,
                          maxLines: null,
                          keyboardType: TextInputType.multiline,
                          textCapitalization: TextCapitalization.sentences,
                          textAlignVertical: TextAlignVertical.top,
                          style: MeadowText.reading,
                          cursorColor: MeadowColors.sage,
                          decoration: InputDecoration.collapsed(
                            // A prompt is a hint, never inserted text.
                            hintText: c.template == WritingTemplate.freeForm
                                ? 'Start writing…'
                                : c.template.prompt,
                            hintStyle: MeadowText.reading.copyWith(
                              color: MeadowColors.muted,
                            ),
                          ),
                        ),
                      ),
                      const Divider(height: 28),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Flexible(
                            child: Semantics(
                              liveRegion: true,
                              child: Text(
                                enough
                                    ? '$words words'
                                    : '$words / $minimumJournalWords words',
                                style: MeadowText.footnote.copyWith(
                                  fontWeight: FontWeight.w600,
                                  color: enough
                                      ? MeadowColors.sage
                                      : MeadowColors.muted,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Flexible(
                            child: _TemplatePill(
                              template: c.template,
                              onTap: _chooseTemplate,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              PrimaryButton(label: 'Done', onPressed: enough ? c.submit : null),
            ],
          ),
        ),
      ),
    );
  }
}

/// "Use a template", or the chosen template's name once one is picked, so
/// the choice stays visible.
class _TemplatePill extends StatelessWidget {
  const _TemplatePill({required this.template, required this.onTap});

  final WritingTemplate template;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final label = template == WritingTemplate.freeForm
        ? 'Use a template'
        : template.title;
    return Semantics(
      button: true,
      label: template == WritingTemplate.freeForm
          ? 'Use a template'
          : 'Template: ${template.title}. Change',
      excludeSemantics: true,
      child: GestureDetector(
        onTap: onTap,
        child: PressScale(
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              minHeight: MeadowSpace.minTapTarget,
            ),
            child: Center(
              widthFactor: 1,
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 7,
                ),
                decoration: const BoxDecoration(
                  color: MeadowColors.sageFill,
                  borderRadius: MeadowRadius.pillAll,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const MeadowIcon(
                      MeadowIcons.template,
                      size: 15,
                      color: MeadowColors.forest,
                    ),
                    const SizedBox(width: 6),
                    Flexible(
                      child: Text(
                        label,
                        overflow: TextOverflow.ellipsis,
                        style: MeadowText.footnote.copyWith(
                          color: MeadowColors.forest,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
