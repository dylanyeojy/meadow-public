import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../theme/theme.dart';

/// A development screen showing every token, for checking the theme on a
/// real device. Reached from the More tab; removed before release.
class ThemeGallery extends StatelessWidget {
  const ThemeGallery({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: MeadowSpace.screen,
          children: [
            if (context.canPop())
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton(
                  onPressed: () => context.pop(),
                  child: const Text('Close'),
                ),
              ),
            const Text('Meadow theme', style: MeadowText.title1),
            const SizedBox(height: 4),
            const _Caption('Every token, as the app will draw it.'),
            const _Section('Palette', _Palette()),
            const _Section('Type', _TypeScale()),
            const _Section('Actions', _Actions()),
            const _Section('Controls', _Controls()),
            const _Section('Calendar mood scale', _MoodScale()),
            const _Section('Chart series', _Series()),
            const _Section('Crisis field', _CrisisSample()),
          ],
        ),
      ),
    );
  }
}

class _Section extends StatelessWidget {
  const _Section(this.title, this.child);

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 32),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title.toUpperCase(),
            style: MeadowText.caption.copyWith(
              color: MeadowColors.muted,
              letterSpacing: 0.4,
            ),
          ),
          const SizedBox(height: 12),
          child,
        ],
      ),
    );
  }
}

class _Caption extends StatelessWidget {
  const _Caption(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Text(
    text,
    style: MeadowText.footnote.copyWith(color: MeadowColors.muted),
  );
}

class _Palette extends StatelessWidget {
  const _Palette();

  static const _families = {
    'Neutral': {
      0: MeadowPalette.neutral0,
      50: MeadowPalette.neutral50,
      100: MeadowPalette.neutral100,
      200: MeadowPalette.neutral200,
      600: MeadowPalette.neutral600,
      700: MeadowPalette.neutral700,
      900: MeadowPalette.neutral900,
    },
    'Sage': {
      100: MeadowPalette.sage100,
      200: MeadowPalette.sage200,
      300: MeadowPalette.sage300,
      400: MeadowPalette.sage400,
      500: MeadowPalette.sage500,
      600: MeadowPalette.sage600,
      700: MeadowPalette.sage700,
      800: MeadowPalette.sage800,
      900: MeadowPalette.sage900,
    },
    'Ochre': {
      100: MeadowPalette.ochre100,
      200: MeadowPalette.ochre200,
      600: MeadowPalette.ochre600,
      700: MeadowPalette.ochre700,
      900: MeadowPalette.ochre900,
    },
    'Clay': {
      100: MeadowPalette.clay100,
      600: MeadowPalette.clay600,
      700: MeadowPalette.clay700,
    },
    'Blue': {600: MeadowPalette.blue600},
  };

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final MapEntry(key: family, value: steps)
            in _families.entries) ...[
          Text(family, style: MeadowText.subhead),
          const SizedBox(height: 6),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (final MapEntry(key: step, value: colour) in steps.entries)
                _Swatch(step: step, colour: colour),
            ],
          ),
          const SizedBox(height: 14),
        ],
      ],
    );
  }
}

class _Swatch extends StatelessWidget {
  const _Swatch({required this.step, required this.colour});

  final int step;
  final Color colour;

  @override
  Widget build(BuildContext context) {
    final label = colour.computeLuminance() > 0.4
        ? MeadowColors.ink
        : MeadowColors.surface;
    final hex = colour.toARGB32().toRadixString(16).substring(2).toUpperCase();
    Text line(String text) => Text(
      text,
      maxLines: 1,
      softWrap: false,
      overflow: TextOverflow.clip,
      style: MeadowText.caption.copyWith(color: label),
    );
    return Container(
      width: 72,
      height: 64,
      padding: const EdgeInsets.all(7),
      decoration: BoxDecoration(
        color: colour,
        borderRadius: MeadowRadius.smallAll,
        border: Border.all(color: MeadowColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [line('$step'), line(hex)],
      ),
    );
  }
}

class _TypeScale extends StatelessWidget {
  const _TypeScale();

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final MapEntry(key: name, value: style) in MeadowText.all.entries)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _Caption('$name, ${style.fontSize!.toInt()}'),
                Text(
                  name == 'reading' || name.startsWith('quote')
                      ? 'Today felt heavy in the morning, but the walk helped.'
                      : 'How are you today?',
                  style: style,
                ),
              ],
            ),
          ),
      ],
    );
  }
}

class _Actions extends StatelessWidget {
  const _Actions();

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        FilledButton(onPressed: () {}, child: const Text('Primary')),
        const SizedBox(height: MeadowSpace.stackTight),
        FilledButton(
          style: MeadowButtons.caution,
          onPressed: () {},
          child: const Text('Heightened caution'),
        ),
        const SizedBox(height: MeadowSpace.stackTight),
        FilledButton(
          style: MeadowButtons.destructive,
          onPressed: () {},
          child: const Text('Delete account'),
        ),
        const SizedBox(height: MeadowSpace.stackTight),
        const FilledButton(onPressed: null, child: Text('Disabled')),
        TextButton(onPressed: () {}, child: const Text('Back to home')),
        const SizedBox(height: 8),
        Text(
          'A sage link',
          style: MeadowText.callout.copyWith(
            color: MeadowColors.sage,
            fontWeight: FontWeight.w700,
          ),
        ),
      ],
    );
  }
}

class _Controls extends StatefulWidget {
  const _Controls();

  @override
  State<_Controls> createState() => _ControlsState();
}

class _ControlsState extends State<_Controls> {
  bool _on = true;
  int _rating = 4;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const TextField(
          decoration: InputDecoration(hintText: 'Paste your key'),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Switch(value: _on, onChanged: (v) => setState(() => _on = v)),
            const SizedBox(width: 8),
            Text(_on ? 'On' : 'Off', style: MeadowText.body),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            for (var n = 1; n <= 5; n++)
              GestureDetector(
                onTap: () => setState(() => _rating = n),
                child: Container(
                  width: MeadowSpace.minTapTarget,
                  height: MeadowSpace.minTapTarget,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: n == _rating ? MeadowColors.sage : MeadowColors.sand,
                    border: n == _rating
                        ? null
                        : Border.all(color: MeadowColors.border),
                    boxShadow: n == _rating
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
                    '$n',
                    style: MeadowText.headline.copyWith(
                      color: n == _rating
                          ? MeadowColors.surface
                          : MeadowColors.muted,
                    ),
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 12),
        const Wrap(
          spacing: 8,
          children: [
            _Chip('Selected', selected: true),
            _Chip('Unselected', selected: false),
            _Badge('Moderate'),
          ],
        ),
      ],
    );
  }
}

class _Chip extends StatelessWidget {
  const _Chip(this.label, {required this.selected});

  final String label;
  final bool selected;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: selected ? MeadowColors.sageFill : MeadowColors.surface,
        borderRadius: MeadowRadius.controlAll,
        border: Border.all(
          color: selected ? MeadowColors.sage : MeadowColors.border,
          width: selected ? 1.5 : 1,
        ),
      ),
      child: Text(
        label,
        style: MeadowText.callout.copyWith(
          color: selected ? MeadowColors.forest : MeadowColors.muted,
          fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
        ),
      ),
    );
  }
}

class _Badge extends StatelessWidget {
  const _Badge(this.label);

  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
      decoration: const BoxDecoration(
        color: MeadowColors.ochreFill,
        borderRadius: MeadowRadius.pillAll,
      ),
      child: Text(
        label,
        style: MeadowText.footnote.copyWith(
          color: MeadowColors.ochreInk,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

class _MoodScale extends StatelessWidget {
  const _MoodScale();

  @override
  Widget build(BuildContext context) {
    Widget cell(
      String day, {
      Color? fill,
      bool outline = false,
      bool today = false,
      bool future = false,
    }) {
      return Expanded(
        child: AspectRatio(
          aspectRatio: 1,
          child: Container(
            margin: const EdgeInsets.all(3.5),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: fill,
              borderRadius: MeadowRadius.smallAll,
              border: today
                  ? Border.all(color: MeadowColors.forest, width: 2)
                  : outline
                  ? Border.all(color: MeadowColors.borderStrong)
                  : null,
            ),
            child: Text(
              day,
              style: MeadowText.footnote.copyWith(
                fontSize: 14,
                color: future ? MeadowColors.muted : MeadowColors.ink,
                fontWeight: fill != null ? FontWeight.w700 : FontWeight.w400,
              ),
            ),
          ),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            for (var r = 1; r <= 5; r++)
              cell('$r', fill: MeadowColors.mood(r), today: r == 5),
            cell('6', outline: true),
            cell('7', future: true),
          ],
        ),
        const SizedBox(height: 6),
        const _Caption(
          'Ratings 1 to 5, a past day with no entry, a future day. '
          'Today carries the ring.',
        ),
      ],
    );
  }
}

class _Series extends StatelessWidget {
  const _Series();

  @override
  Widget build(BuildContext context) {
    const series = {
      'Mood': MeadowColors.moodSeries,
      'Sleep': MeadowColors.sleepSeries,
      'Anxiety': MeadowColors.anxietySeries,
      'Social': MeadowColors.socialSeries,
    };
    return Container(
      padding: const EdgeInsets.all(MeadowSpace.card),
      decoration: BoxDecoration(
        color: MeadowColors.surface,
        borderRadius: MeadowRadius.cardAll,
        border: Border.all(color: MeadowColors.border),
      ),
      child: Column(
        children: [
          for (final MapEntry(key: name, value: colour) in series.entries)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Row(
                children: [
                  SizedBox(
                    width: 72,
                    child: Text(name, style: MeadowText.subhead),
                  ),
                  Expanded(
                    child: Container(
                      height: 3,
                      decoration: BoxDecoration(
                        color: colour,
                        borderRadius: MeadowRadius.pillAll,
                      ),
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _CrisisSample extends StatelessWidget {
  const _CrisisSample();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(MeadowSpace.screenSide),
      decoration: const BoxDecoration(
        color: MeadowColors.crisisField,
        borderRadius: MeadowRadius.cardAll,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            "You don't have to carry this alone",
            style: MeadowText.title1.copyWith(
              color: MeadowColors.crisisHeading,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            'People are ready to talk with you right now, any hour.',
            style: MeadowText.reading.copyWith(color: MeadowColors.crisisBody),
          ),
          const SizedBox(height: 20),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
            decoration: const BoxDecoration(
              color: MeadowColors.surface,
              borderRadius: MeadowRadius.cardAll,
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'MIASA Crisis Helpline',
                        style: MeadowText.headline,
                      ),
                      Text(
                        '1800-180-066',
                        style: MeadowText.title3.copyWith(
                          color: MeadowColors.sage,
                        ),
                      ),
                      Text(
                        '24 hours · free and confidential',
                        style: MeadowText.caption.copyWith(
                          color: MeadowColors.muted,
                          fontWeight: FontWeight.w400,
                        ),
                      ),
                    ],
                  ),
                ),
                Container(
                  width: 48,
                  height: 48,
                  decoration: const BoxDecoration(
                    color: MeadowColors.sage,
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.call_outlined,
                    color: MeadowColors.surface,
                    size: 20,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          Text(
            "If you're in immediate danger, call 999.",
            textAlign: TextAlign.center,
            style: MeadowText.footnote.copyWith(
              color: MeadowColors.crisisTertiary,
            ),
          ),
          const SizedBox(height: 18),
          FilledButton(
            style: MeadowButtons.crisisGhost,
            onPressed: () {},
            child: const Text('Back to home'),
          ),
        ],
      ),
    );
  }
}
