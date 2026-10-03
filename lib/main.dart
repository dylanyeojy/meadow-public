import 'package:flutter/material.dart';

import 'dev/theme_gallery.dart';
import 'theme/theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  MeadowTheme.registerFontLicences();
  runApp(const MeadowApp());
}

class MeadowApp extends StatelessWidget {
  const MeadowApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Meadow',
      debugShowCheckedModeBanner: false,
      theme: MeadowTheme.build(),
      // Temporary, until the first real screens exist.
      home: const ThemeGallery(),
    );
  }
}
