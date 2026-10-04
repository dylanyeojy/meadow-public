import 'package:go_router/go_router.dart';

import '../check_in/check_in_flow.dart';
import '../dev/theme_gallery.dart';
import '../screens/placeholder_screen.dart';
import 'app_shell.dart';
import 'routes.dart';

/// Builds the app's router. A function rather than a single instance, so
/// each test gets a fresh one.
///
/// The four destinations live in a [StatefulShellRoute], one branch each,
/// under the bottom navigation. Everything else is pushed over the top on
/// the root navigator, covering the navigation bar.
GoRouter buildRouter() {
  return GoRouter(
    initialLocation: Routes.home,
    routes: [
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => AppShell(navigationShell: shell),
        branches: [
          _branch(Routes.home, const PlaceholderScreen.home()),
          _branch(Routes.calendar, const PlaceholderScreen.calendar()),
          _branch(Routes.stats, const PlaceholderScreen.stats()),
          _branch(Routes.more, const PlaceholderScreen.more()),
        ],
      ),
      GoRoute(
        path: Routes.checkIn,
        builder: (context, state) => const CheckInFlow(),
      ),
      GoRoute(
        path: Routes.themeGallery,
        builder: (context, state) => const ThemeGallery(),
      ),
    ],
  );
}

StatefulShellBranch _branch(String path, PlaceholderScreen screen) {
  return StatefulShellBranch(
    routes: [GoRoute(path: path, builder: (context, state) => screen)],
  );
}
