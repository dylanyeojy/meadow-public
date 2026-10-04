import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import 'app/router.dart';
import 'app/services.dart';
import 'data/check_in_api.dart';
import 'data/fake_check_in_api.dart';
import 'theme/theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  MeadowTheme.registerFontLicences();
  runApp(const MeadowApp());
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
      builder: (context, child) =>
          AppServices(checkInApi: _checkInApi, child: child!),
    );
  }
}
