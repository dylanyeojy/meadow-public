import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../app/routes.dart';
import '../theme/theme.dart';

/// Stands in for a screen not built yet, so navigation can be exercised
/// end to end. Each is replaced as its real screen is built.
class PlaceholderScreen extends StatelessWidget {
  const PlaceholderScreen.home({super.key})
      : title = 'Home',
        screen = 'Screen 17',
        showDevTools = false;

  const PlaceholderScreen.calendar({super.key})
      : title = 'Calendar',
        screen = 'Screen 18',
        showDevTools = false;

  const PlaceholderScreen.stats({super.key})
      : title = 'Your trends',
        screen = 'Screen 20',
        showDevTools = false;

  const PlaceholderScreen.more({super.key})
      : title = 'More',
        screen = 'Screen 21',
        showDevTools = true;

  const PlaceholderScreen.checkIn({super.key})
      : title = 'New check-in',
        screen = 'Screens 6 to 9',
        showDevTools = false;

  final String title;
  final String screen;
  final bool showDevTools;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: ListView(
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
          Text(title, style: MeadowText.title1),
          const SizedBox(height: 4),
          Text(
            '$screen. Not built yet.',
            style: MeadowText.callout.copyWith(color: MeadowColors.muted),
          ),
          if (showDevTools) ...[
            const SizedBox(height: 32),
            Text(
              'DEVELOPMENT',
              style: MeadowText.caption.copyWith(
                color: MeadowColors.muted,
                letterSpacing: 0.4,
              ),
            ),
            const SizedBox(height: 8),
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton(
                style: TextButton.styleFrom(foregroundColor: MeadowColors.sage),
                onPressed: () => context.push(Routes.themeGallery),
                child: const Text('Theme gallery'),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
