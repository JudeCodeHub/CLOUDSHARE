import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/features/auth/welcome_screen.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('fits a short screen by scrolling', (tester) async {
    tester.view.physicalSize = const Size(320, 400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      MaterialApp(theme: lightTheme(), home: const WelcomeScreen()),
    );

    expect(tester.takeException(), isNull);
    await tester.scrollUntilVisible(find.text('Log in'), 100);
    expect(find.text('Log in'), findsOneWidget);
  });
}
