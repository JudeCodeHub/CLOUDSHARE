import 'package:cloudshare/widgets/app_button.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  Future<int> tapButton(WidgetTester tester, {required bool isLoading}) async {
    var taps = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: AppButton(
            label: 'Save',
            isLoading: isLoading,
            onPressed: () => taps++,
          ),
        ),
      ),
    );
    await tester.tap(find.byType(AppButton));
    return taps;
  }

  testWidgets('shows its label and can be tapped', (tester) async {
    expect(await tapButton(tester, isLoading: false), 1);
    expect(find.text('Save'), findsOneWidget);
  });

  testWidgets('shows a spinner and ignores taps while loading', (tester) async {
    expect(await tapButton(tester, isLoading: true), 0);
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    expect(find.text('Save'), findsNothing);
  });
}
