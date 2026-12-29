import 'dart:convert';

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/features/drive/drive_file.dart';
import 'package:cloudshare/features/drive/image_preview.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

// The smallest picture there is: one clear dot
final _dot = base64Decode(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ'
  'AAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
);

final _file = DriveFile(
  id: 'a1',
  name: 'beach.png',
  mimeType: 'image/png',
  size: 70,
  createdAt: DateTime(2026),
);

Future<void> _open(WidgetTester tester, ImageProvider image) async {
  await tester.pumpWidget(
    ProviderScope(
      overrides: [previewImageProvider.overrideWithValue((_, _) => image)],
      child: MaterialApp(
        theme: lightTheme(),
        home: Scaffold(
          body: ImagePreview(file: _file, url: 'u'),
        ),
      ),
    ),
  );
  await tester.runAsync(
    () => precacheImage(
      image,
      tester.element(find.byType(ImagePreview)),
      onError: (_, _) {},
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('zooms in and out with a double tap', (tester) async {
    await _open(tester, MemoryImage(_dot));
    final viewer = tester.widget<InteractiveViewer>(
      find.byType(InteractiveViewer),
    );
    double scale() =>
        viewer.transformationController!.value.getMaxScaleOnAxis();

    Future<void> doubleTap() async {
      await tester.tap(find.byType(ImagePreview));
      await tester.pump(const Duration(milliseconds: 100));
      await tester.tap(find.byType(ImagePreview));
      await tester.pumpAndSettle();
    }

    await doubleTap();
    expect(scale(), 2.5);
    await doubleTap();
    expect(scale(), 1);
  });

  testWidgets('says when the picture cannot be shown', (tester) async {
    await _open(tester, MemoryImage(utf8.encode('not a picture')));

    expect(find.text("Couldn't show this picture"), findsOneWidget);
  });
}
