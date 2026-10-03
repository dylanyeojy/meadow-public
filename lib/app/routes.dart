/// Every path in the app, in one place.
abstract final class Routes {
  // The four destinations in the bottom navigation.
  static const home = '/home';
  static const calendar = '/calendar';
  static const stats = '/stats';
  static const more = '/more';

  /// The daily check-in flow, opened over everything.
  static const checkIn = '/check-in';

  /// Development screens, removed before release.
  static const themeGallery = '/dev/theme';
}
