import 'package:cloudshare/app/app.dart';
import 'package:cloudshare/core/server_health.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('moves between screens and back', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          serverHealthProvider.overrideWith((ref) => null),
          currentUserProvider.overrideWith((ref) => null),
        ],
        child: const CloudShareApp(),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('CloudShare'), findsOneWidget);

    await tester.tap(find.text('Log in'));
    await tester.pumpAndSettle();
    expect(find.text('Forgot password'), findsOneWidget);

    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.text('CloudShare'), findsOneWidget);
  });
}
