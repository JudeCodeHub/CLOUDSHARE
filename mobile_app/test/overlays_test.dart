import 'package:cloudshare/widgets/overlays.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  Future<bool?> answer(WidgetTester tester, String button) async {
    bool? result;
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) => TextButton(
            onPressed: () async => result = await confirmAction(
              context,
              title: 'Delete?',
              message: 'This cannot be undone.',
              actionLabel: 'Delete',
            ),
            child: const Text('Open'),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Open'));
    await tester.pumpAndSettle();
    await tester.tap(find.text(button));
    await tester.pumpAndSettle();
    return result;
  }

  testWidgets('confirm box returns true only for the action', (tester) async {
    expect(await answer(tester, 'Delete'), isTrue);
  });

  testWidgets('confirm box returns false for cancel', (tester) async {
    expect(await answer(tester, 'Cancel'), isFalse);
  });
}
