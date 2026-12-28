import 'package:cloudshare/widgets/state_views.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('error view can try again', (tester) async {
    var retries = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ErrorView(message: 'No internet', onRetry: () => retries++),
        ),
      ),
    );

    await tester.tap(find.text('Try again'));

    expect(find.text('No internet'), findsOneWidget);
    expect(retries, 1);
  });
}
