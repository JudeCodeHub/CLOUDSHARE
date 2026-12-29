import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/features/drive/uploads.dart';
import 'package:cloudshare/features/drive/uploads_screen.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

UploadItem _item(int id, String name, UploadState status, {String? problem}) {
  return UploadItem(
    id: id,
    batch: 1,
    file: (name: name, path: '/$name', size: 2048),
    status: status,
    fraction: 0.5,
    problem: problem,
    isSeen: true,
  );
}

Future<void> _open(WidgetTester tester, List<UploadItem> items) async {
  await tester.pumpWidget(
    ProviderScope(
      overrides: [uploadsProvider.overrideWithBuild((ref, _) => items)],
      child: MaterialApp(theme: lightTheme(), home: const UploadsScreen()),
    ),
  );
}

void main() {
  testWidgets('says when there is nothing', (tester) async {
    await _open(tester, const []);
    expect(find.text('No uploads'), findsOneWidget);
  });

  testWidgets('groups uploads by how they went', (tester) async {
    await _open(tester, [
      _item(1, 'going.txt', UploadState.uploading),
      _item(2, 'done.txt', UploadState.done),
      _item(3, 'bad.txt', UploadState.failed, problem: 'Too big'),
    ]);

    expect(find.text('In progress'), findsOneWidget);
    expect(find.text('1 KB of 2 KB'), findsOneWidget);
    expect(find.text('Done'), findsOneWidget);
    expect(find.text('Failed'), findsOneWidget);
    expect(find.text('Too big'), findsOneWidget);
    expect(find.text('Retry'), findsOneWidget);
    expect(find.byTooltip('Cancel upload'), findsOneWidget);
  });
}
