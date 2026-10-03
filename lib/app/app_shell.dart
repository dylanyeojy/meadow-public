import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import 'nav_bar.dart';
import 'routes.dart';

/// The frame around the four destinations. Each tab keeps its own
/// navigation stack, so switching tabs and back returns to where the user
/// was.
class AppShell extends StatelessWidget {
  const AppShell({super.key, required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: navigationShell,
      bottomNavigationBar: MeadowNavBar(
        currentIndex: navigationShell.currentIndex,
        // Tapping the active tab again returns it to its first screen.
        onSelect: (index) => navigationShell.goBranch(
          index,
          initialLocation: index == navigationShell.currentIndex,
        ),
        onCheckIn: () => context.push(Routes.checkIn),
      ),
    );
  }
}
