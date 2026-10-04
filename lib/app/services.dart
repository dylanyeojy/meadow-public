import 'package:flutter/widgets.dart';

import '../data/check_in_api.dart';

/// The app's connections to the outside world, provided once at the root
/// so screens never construct their own. Tests and development swap in
/// fakes here.
class AppServices extends InheritedWidget {
  const AppServices({
    super.key,
    required this.checkInApi,
    required super.child,
  });

  final CheckInApi checkInApi;

  static AppServices of(BuildContext context) {
    final services = context.dependOnInheritedWidgetOfExactType<AppServices>();
    assert(services != null, 'No AppServices above this widget');
    return services!;
  }

  @override
  bool updateShouldNotify(AppServices oldWidget) =>
      checkInApi != oldWidget.checkInApi;
}
