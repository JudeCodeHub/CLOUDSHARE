import 'package:cloudshare/app/app.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('shows the app name', (tester) async {
    await tester.pumpWidget(const CloudShareApp());

    expect(find.text('CloudShare'), findsOneWidget);
  });
}
