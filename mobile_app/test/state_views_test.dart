import 'package:cloudshare/core/api_error.dart';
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

  testWidgets('tells a lost connection from other problems', (tester) async {
    Future<void> show(Object error) => tester.pumpWidget(
      MaterialApp(home: ErrorView.of(error, onRetry: () {})),
    );

    await show(const ApiError('The server took too long.', isOffline: true));
    expect(find.text('No connection'), findsOneWidget);
    expect(find.text('The server took too long.'), findsOneWidget);

    await show(const ApiError('Folder is locked', status: 400));
    expect(find.text('Something went wrong'), findsOneWidget);
  });
}
