import 'package:cloudshare/app/app.dart';
import 'package:cloudshare/core/api_error.dart';
import 'package:cloudshare/core/server_health.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('offers to try again when the server is away', (tester) async {
    var isAway = true;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          serverHealthProvider.overrideWith((ref) => null),
          currentUserProvider.overrideWith((ref) async {
            if (isAway) throw const ApiError("Can't reach the server.");
            return null;
          }),
        ],
        child: const CloudShareApp(),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text("Can't reach the server."), findsOneWidget);

    isAway = false;
    await tester.tap(find.text('Try again'));
    await tester.pumpAndSettle();
    expect(find.text('Log in'), findsOneWidget);
  });
}
