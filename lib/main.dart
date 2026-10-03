import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import 'app/router.dart';
import 'theme/theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  MeadowTheme.registerFontLicences();
  runApp(const MeadowApp());
}

class MeadowApp extends StatefulWidget {
  const MeadowApp({super.key});

  @override
  State<MeadowApp> createState() => _MeadowAppState();
}

class _MeadowAppState extends State<MeadowApp> {
  late final GoRouter _router = buildRouter();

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
    );
  }
}
