import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';

import '../theme/theme.dart';

/// Screen 9, the holding screen of §3.6.4, shown while the backend runs
/// the classifier and the language model.
///
/// No progress bar, no percentage, no cancel. The wait cannot be known in
/// advance, and a stalled bar reads worse than a calm animation, so the
/// breathing rhythm paces the wait rather than measuring it. This is the
/// one animation outside the four permitted motions, and the specification
/// keeps it deliberately.
class HoldingScreen extends StatefulWidget {
  const HoldingScreen({super.key});

  @override
  State<HoldingScreen> createState() => _HoldingScreenState();
}

class _HoldingScreenState extends State<HoldingScreen>
    with SingleTickerProviderStateMixin {
  late final Ticker _ticker = createTicker(
    (elapsed) => _elapsed.value = elapsed,
  );
  final _elapsed = ValueNotifier(Duration.zero);

  @override
  void initState() {
    super.initState();
    _ticker.start();
  }

  @override
  void dispose() {
    _ticker.dispose();
    _elapsed.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduced = MeadowMotion.reduced(context);
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 32),
            child: Semantics(
              liveRegion: true,
              label: 'Taking a moment. Reading through what you wrote.',
              child: ExcludeSemantics(
                child: ValueListenableBuilder(
                  valueListenable: _elapsed,
                  builder: (context, elapsed, _) => Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      _Breathing(elapsed: elapsed, reduced: reduced),
                      const SizedBox(height: 32),
                      const Text('Taking a moment', style: MeadowText.title3),
                      const SizedBox(height: 8),
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 240),
                        child: Text(
                          "Reading through what you wrote, gently. This won't take long.",
                          textAlign: TextAlign.center,
                          style: MeadowText.body.copyWith(
                            color: MeadowColors.muted,
                          ),
                        ),
                      ),
                      const SizedBox(height: 26),
                      _Dots(elapsed: elapsed, reduced: reduced),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// The phase, 0 to 1, of a looping animation of [period] that started
/// [delay] after [elapsed] began. Before its delay, an animation holds at 0,
/// as a CSS animation-delay does.
double _phase(Duration elapsed, Duration period, Duration delay) {
  final t = elapsed - delay;
  if (t.isNegative) return 0;
  return (t.inMicroseconds % period.inMicroseconds) / period.inMicroseconds;
}

/// Three concentric circles breathing in and out over three seconds,
/// offset by 0.4s each. Under reduced motion they keep the fade and drop
/// the scaling.
class _Breathing extends StatelessWidget {
  const _Breathing({required this.elapsed, required this.reduced});

  final Duration elapsed;
  final bool reduced;

  @override
  Widget build(BuildContext context) {
    Widget circle(int i, double size, Color colour, Widget? child) {
      final p = _phase(
        elapsed,
        MeadowMotion.breatheDuration,
        MeadowMotion.breatheDelays[i],
      );
      // Keyframes 0% to 50% to 100%, eased each way.
      final u = Curves.easeInOut.transform(p < 0.5 ? p * 2 : (1 - p) * 2);
      final scale = reduced ? 1.0 : 1 + (MeadowMotion.breatheScale - 1) * u;
      return Opacity(
        opacity: 0.9 + 0.1 * u,
        child: Transform.scale(
          scale: scale,
          child: Container(
            width: size,
            height: size,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: colour, shape: BoxShape.circle),
            child: child,
          ),
        ),
      );
    }

    return circle(
      0,
      120,
      MeadowColors.sageFill,
      circle(
        1,
        78,
        MeadowPalette.sage300,
        circle(2, 42, MeadowColors.sageMark, null),
      ),
    );
  }
}

/// Three dots rising and brightening in turn over 1.4s. Under reduced
/// motion they only brighten.
class _Dots extends StatelessWidget {
  const _Dots({required this.elapsed, required this.reduced});

  final Duration elapsed;
  final bool reduced;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (var i = 0; i < 3; i++) ...[
          if (i > 0) const SizedBox(width: 7),
          Builder(
            builder: (context) {
              final p = _phase(
                elapsed,
                MeadowMotion.dotDuration,
                MeadowMotion.dotDelays[i],
              );
              // Keyframes 0% rest, 40% peak, 80% to 100% rest.
              final u = p < 0.4
                  ? Curves.easeInOut.transform(p / 0.4)
                  : p < 0.8
                  ? Curves.easeInOut.transform((0.8 - p) / 0.4)
                  : 0.0;
              return Transform.translate(
                offset: Offset(0, reduced ? 0 : -4 * u),
                child: Opacity(
                  opacity: 0.25 + 0.75 * u,
                  child: Container(
                    width: 8,
                    height: 8,
                    decoration: const BoxDecoration(
                      color: MeadowColors.sageMark,
                      shape: BoxShape.circle,
                    ),
                  ),
                ),
              );
            },
          ),
        ],
      ],
    );
  }
}
