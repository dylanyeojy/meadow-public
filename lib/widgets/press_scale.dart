import 'package:flutter/widgets.dart';

import '../theme/theme.dart';

/// Press feedback, the first of the four permitted motions: the child
/// scales to 0.97 while a finger is down. It listens without taking the
/// gesture, so it wraps buttons that handle their own taps.
///
/// Under reduced motion it does nothing, since scaling is movement.
class PressScale extends StatefulWidget {
  const PressScale({
    super.key,
    required this.child,
    this.enabled = true,
    this.scale = MeadowMotion.pressScale,
  });

  final Widget child;
  final bool enabled;

  /// [MeadowMotion.rowPressScale] for list rows.
  final double scale;

  @override
  State<PressScale> createState() => _PressScaleState();
}

class _PressScaleState extends State<PressScale> {
  bool _down = false;

  void _set(bool down) {
    if (_down != down) setState(() => _down = down);
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.enabled || MeadowMotion.reduced(context)) return widget.child;
    return Listener(
      onPointerDown: (_) => _set(true),
      onPointerUp: (_) => _set(false),
      onPointerCancel: (_) => _set(false),
      child: AnimatedScale(
        scale: _down ? widget.scale : 1,
        duration: MeadowMotion.pressDuration,
        curve: MeadowMotion.easeOut,
        child: widget.child,
      ),
    );
  }
}
