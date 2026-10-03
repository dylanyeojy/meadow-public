import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meadow/main.dart';
import 'package:meadow/theme/theme.dart';

void main() {
  testWidgets('the app starts on the sand background with the Meadow theme',
      (tester) async {
    await tester.pumpWidget(const MeadowApp());

    final app = tester.widget<MaterialApp>(find.byType(MaterialApp));
    expect(app.title, 'Meadow');
    expect(app.theme!.scaffoldBackgroundColor, MeadowColors.sand);
    expect(app.theme!.colorScheme.primary, MeadowColors.sage);
    expect(find.text('Meadow theme'), findsOneWidget);
  });

  testWidgets('primary buttons use the action colour and a 44px minimum',
      (tester) async {
    await tester.pumpWidget(MaterialApp(
      theme: MeadowTheme.build(),
      home: Scaffold(
        body: FilledButton(onPressed: () {}, child: const Text('Done')),
      ),
    ));

    final size = tester.getSize(find.byType(FilledButton));
    expect(size.height, greaterThanOrEqualTo(MeadowSpace.minTapTarget));

    final style = Theme.of(tester.element(find.text('Done'))).filledButtonTheme.style!;
    expect(style.backgroundColor!.resolve({}), MeadowColors.sage);
    expect(style.foregroundColor!.resolve({}), MeadowColors.surface);
    expect(
      style.backgroundColor!.resolve({WidgetState.disabled}),
      MeadowColors.disabledFill,
    );
  });
}
