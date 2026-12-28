import 'package:cloudshare/app/app.dart';
import 'package:cloudshare/core/server_health.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('each tab remembers its place', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [serverHealthProvider.overrideWith((ref) => null)],
        child: const CloudShareApp(),
      ),
    );
    await tester.pumpAndSettle();

    Future<void> tap(Finder finder) async {
      await tester.tap(finder);
      await tester.pumpAndSettle();
    }

    final bar = find.byType(NavigationBar);
    Finder tab(String name) =>
        find.descendant(of: bar, matching: find.text(name));

    await tap(find.text('Open the app'));
    await tap(find.text('Open a folder'));
    expect(find.byType(FloatingActionButton), findsOneWidget);

    await tap(tab('Trash'));
    expect(find.text('A folder'), findsNothing);
    expect(find.byType(FloatingActionButton), findsNothing);

    await tap(tab('Drive'));
    expect(find.text('A folder'), findsOneWidget);

    await tap(tab('Drive'));
    expect(find.text('My Drive'), findsOneWidget);
  });
}
