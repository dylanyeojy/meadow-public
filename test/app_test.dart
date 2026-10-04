import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meadow/app/nav_bar.dart';
import 'package:meadow/main.dart';
import 'package:meadow/theme/theme.dart';

/// A bottom navigation item by its label, scoped to the bar so a page
/// heading with the same words does not match.
Finder navItem(String label) => find.descendant(
  of: find.byType(MeadowNavBar),
  matching: find.bySemanticsLabel(label),
);

void main() {
  testWidgets('the app starts on Home with the Meadow theme', (tester) async {
    await tester.pumpWidget(const MeadowApp());
    await tester.pumpAndSettle();

    final app = tester.widget<MaterialApp>(find.byType(MaterialApp));
    expect(app.title, 'Meadow');
    expect(app.theme!.scaffoldBackgroundColor, MeadowColors.sand);
    expect(app.theme!.colorScheme.primary, MeadowColors.sage);
    expect(find.text('Home'), findsWidgets);
  });

  group('bottom navigation', () {
    testWidgets('has five items in the specified order', (tester) async {
      await tester.pumpWidget(const MeadowApp());
      await tester.pumpAndSettle();

      final labels = ['Home', 'Calendar', 'Check in', 'Stats', 'More'];
      final positions = [
        for (final label in labels) tester.getCenter(navItem(label)).dx,
      ];
      expect(positions, orderedEquals([...positions]..sort()));
    });

    testWidgets('switches between the four destinations', (tester) async {
      await tester.pumpWidget(const MeadowApp());
      await tester.pumpAndSettle();

      for (final (label, title) in [
        ('Calendar', 'Calendar'),
        ('Stats', 'Your trends'),
        ('More', 'More'),
        ('Home', 'Home'),
      ]) {
        await tester.tap(navItem(label));
        await tester.pumpAndSettle();
        expect(
          find.descendant(
            of: find.byType(ListView),
            matching: find.text(title),
          ),
          findsOneWidget,
          reason: 'tapping $label should show $title',
        );
      }
    });

    testWidgets('Check in opens the flow over the navigation bar, and closes', (
      tester,
    ) async {
      await tester.pumpWidget(const MeadowApp());
      await tester.pumpAndSettle();

      await tester.tap(navItem('Check in'));
      await tester.pumpAndSettle();
      expect(find.text('New check-in'), findsOneWidget);
      expect(
        find.byType(MeadowNavBar),
        findsNothing,
        reason: 'the flow covers the navigation bar',
      );

      await tester.tap(find.bySemanticsLabel('Close check-in'));
      await tester.pumpAndSettle();
      expect(find.byType(MeadowNavBar), findsOneWidget);
    });

    testWidgets('marks only the current destination as selected', (
      tester,
    ) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(const MeadowApp());
      await tester.pumpAndSettle();

      expect(
        tester.getSemantics(navItem('Home')),
        matchesSemantics(
          label: 'Home',
          isButton: true,
          isSelected: true,
          hasSelectedState: true,
        ),
      );
      expect(
        tester.getSemantics(navItem('Stats')),
        matchesSemantics(
          label: 'Stats',
          isButton: true,
          isSelected: false,
          hasSelectedState: true,
        ),
      );
      handle.dispose();
    });
  });

  testWidgets('primary buttons use the action colour and a 44px minimum', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: MeadowTheme.build(),
        home: Scaffold(
          body: FilledButton(onPressed: () {}, child: const Text('Done')),
        ),
      ),
    );

    final size = tester.getSize(find.byType(FilledButton));
    expect(size.height, greaterThanOrEqualTo(MeadowSpace.minTapTarget));

    final style = Theme.of(
      tester.element(find.text('Done')),
    ).filledButtonTheme.style!;
    expect(style.backgroundColor!.resolve({}), MeadowColors.sage);
    expect(style.foregroundColor!.resolve({}), MeadowColors.surface);
    expect(
      style.backgroundColor!.resolve({WidgetState.disabled}),
      MeadowColors.disabledFill,
    );
  });
}
