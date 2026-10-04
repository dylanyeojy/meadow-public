import 'package:device_preview/device_preview.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import 'app/router.dart';
import 'app/services.dart';
import 'data/check_in_api.dart';
import 'data/fake_check_in_api.dart';
import 'theme/theme.dart';

/// Shows the app inside a phone frame, with controls for device, text size,
/// and orientation, for development in the browser. On in debug builds,
/// off in release, so the shipped APK never contains it. Override either
/// way with `--dart-define=DEVICE_PREVIEW=true` or `=false`.
const devicePreview = bool.fromEnvironment(
  'DEVICE_PREVIEW',
  defaultValue: !kReleaseMode,
);

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  MeadowTheme.registerFontLicences();
  runApp(
    DevicePreview(
      enabled: devicePreview,
      // An Android phone close to the design's 402 by 874 reference.
      defaultDevice: Devices.android.googlePixel9,
      builder: (context) => const MeadowApp(),
    ),
  );
}

class MeadowApp extends StatefulWidget {
  const MeadowApp({super.key, this.checkInApi});

  /// The backend. Until it exists, a [FakeCheckInApi]. Tests pass their own.
  final CheckInApi? checkInApi;

  @override
  State<MeadowApp> createState() => _MeadowAppState();
}

class _MeadowAppState extends State<MeadowApp> {
  late final GoRouter _router = buildRouter();
  late final CheckInApi _checkInApi = widget.checkInApi ?? FakeCheckInApi();

  @override
  void dispose() {
    _router.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'Meadow',
      debugShowCheckedModeBanner: false,
      theme: MeadowTheme.build(),
      routerConfig: _router,
      // Both return the app unchanged when DevicePreview is off.
      locale: DevicePreview.locale(context),
      builder: (context, child) => AppServices(
        checkInApi: _checkInApi,
        child: DevicePreview.appBuilder(context, child),
      ),
    );
  }
}
