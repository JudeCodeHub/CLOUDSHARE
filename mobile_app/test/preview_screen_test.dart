import 'dart:convert';
import 'dart:io';

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/features/drive/download.dart';
import 'package:cloudshare/features/drive/drive_file.dart';
import 'package:cloudshare/features/drive/image_preview.dart';
import 'package:cloudshare/features/drive/open_with.dart';
import 'package:cloudshare/features/drive/preview_link.dart';
import 'package:cloudshare/features/drive/preview_screen.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

// The smallest picture there is: one clear dot
final _dot = MemoryImage(
  base64Decode(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ'
    'AAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  ),
);

DriveFile _file(String name, String type) => DriveFile(
  id: name,
  name: name,
  mimeType: type,
  size: 70,
  createdAt: DateTime(2026),
);

void main() {
  testWidgets('swipes through the pictures, skipping other files', (
    tester,
  ) async {
    final files = [
      _file('a.png', 'image/png'),
      _file('notes.pdf', 'application/pdf'),
      _file('b.png', 'image/png'),
    ];
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          previewImageProvider.overrideWithValue((_, _) => _dot),
          previewLinkProvider.overrideWith(
            (ref, _) => (previewUrl: 'p', downloadUrl: 'd'),
          ),
        ],
        child: MaterialApp(
          theme: lightTheme(),
          home: Builder(
            builder: (context) => TextButton(
              onPressed: () => openPreview(context, files.first, among: files),
              child: const Text('open'),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('open'));
    // The screen slides in; its spinner keeps turning until the picture loads
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    await tester.runAsync(
      () => precacheImage(_dot, tester.element(find.byType(PreviewScreen))),
    );
    await tester.pumpAndSettle();
    expect(find.text('1 of 2 · swipe for more'), findsOneWidget);

    await tester.fling(find.byType(PageView), const Offset(-400, 0), 1000);
    await tester.pumpAndSettle();
    expect(find.text('2 of 2 · swipe for more'), findsOneWidget);
    expect(find.text('b.png'), findsOneWidget);

    // A zoomed picture is dragged around instead of turning the page
    await tester.tap(find.byType(ImagePreview));
    await tester.pump(const Duration(milliseconds: 100));
    await tester.tap(find.byType(ImagePreview));
    await tester.pumpAndSettle();
    await tester.fling(find.byType(PageView), const Offset(400, 0), 1000);
    await tester.pumpAndSettle();
    expect(find.text('2 of 2 · swipe for more'), findsOneWidget);
  });

  testWidgets('downloads the file that is showing', (tester) async {
    final downloaded = <String>[];
    final file = _file('a.zip', 'application/zip');
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          startDownloadProvider.overrideWithValue(
            (file) async => downloaded.add(file.name),
          ),
          previewLinkProvider.overrideWith(
            (ref, _) => (previewUrl: 'p', downloadUrl: 'd'),
          ),
        ],
        child: MaterialApp(
          theme: lightTheme(),
          home: PreviewScreen(files: [file]),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Download'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Download file'));
    await tester.pumpAndSettle();

    expect(downloaded, ['a.zip', 'a.zip']);
    expect(find.text('Downloading a.zip'), findsOneWidget);
  });

  test('copies a file under its own name, inside the folder', () async {
    final folder = await Directory.systemTemp.createTemp();
    addTearDown(() => folder.delete(recursive: true));
    final cached = await File('${folder.path}/x1').writeAsString('hi');

    final copy = await copyForOpening(
      cached.path,
      '../cv.docx',
      Directory('${folder.path}/open'),
    );

    expect(copy, '${folder.path}/open/cv.docx');
    expect(await File(copy).readAsString(), 'hi');
  });

  testWidgets('opens the file that is showing in another app', (tester) async {
    final opened = <String>[];
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          openWithProvider.overrideWithValue(
            (file) async => opened.add(file.name),
          ),
          previewLinkProvider.overrideWith(
            (ref, _) => (previewUrl: 'p', downloadUrl: 'd'),
          ),
        ],
        child: MaterialApp(
          theme: lightTheme(),
          home: PreviewScreen(files: [_file('a.zip', 'application/zip')]),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Open with'));
    await tester.pumpAndSettle();

    expect(opened, ['a.zip']);
  });
}
