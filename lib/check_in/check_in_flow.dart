import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../app/services.dart';
import '../theme/theme.dart';
import '../widgets/common.dart';
import 'check_in_controller.dart';
import 'holding_screen.dart';
import 'journal_screen.dart';
import 'rating_screen.dart';

/// The daily check-in, screens 6 to 9 and the response, as one route.
///
/// The steps share one [CheckInController], so going back from the
/// journal to the ratings keeps both. Back behaves per step: from the
/// journal it returns to the ratings, while sending it does nothing, since
/// there is no cancel, and from the ratings or the response it closes the
/// flow and returns to the tab the user came from.
class CheckInFlow extends StatefulWidget {
  const CheckInFlow({super.key});

  @override
  State<CheckInFlow> createState() => _CheckInFlowState();
}

class _CheckInFlowState extends State<CheckInFlow> {
  late final CheckInController _controller = CheckInController(
    AppServices.of(context).checkInApi,
  );

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _close() => context.pop();

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _controller,
      builder: (context, _) {
        final step = _controller.step;
        return PopScope(
          canPop: step == CheckInStep.rating || step == CheckInStep.response,
          onPopInvokedWithResult: (didPop, _) {
            if (!didPop && step == CheckInStep.journal) {
              _controller.backToRating();
            }
          },
          child: switch (step) {
            CheckInStep.rating => RatingScreen(
              controller: _controller,
              onClose: _close,
            ),
            CheckInStep.journal => JournalScreen(controller: _controller),
            CheckInStep.sending => const HoldingScreen(),
            CheckInStep.response => _ResponsePlaceholder(
              controller: _controller,
              onDone: _close,
            ),
          },
        );
      },
    );
  }
}

/// Stands in for screens 10 to 16 until they are built.
class _ResponsePlaceholder extends StatelessWidget {
  const _ResponsePlaceholder({required this.controller, required this.onDone});

  final CheckInController controller;
  final VoidCallback onDone;

  @override
  Widget build(BuildContext context) {
    final result = controller.result;
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(MeadowSpace.screenSide),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Spacer(),
              const Text('Response', style: MeadowText.title1),
              const SizedBox(height: 8),
              Text(
                result == null
                    ? 'The request failed: ${controller.error}'
                    : 'display.kind: ${result.display.kind.wire}\n\n${result.display.body ?? 'No body.'}',
                style: MeadowText.callout.copyWith(color: MeadowColors.muted),
              ),
              const Spacer(),
              PrimaryButton(label: 'Back to home', onPressed: onDone),
            ],
          ),
        ),
      ),
    );
  }
}
