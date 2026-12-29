import 'dart:convert';
import 'dart:typed_data';

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/features/drive/drive_file.dart';
import 'package:cloudshare/features/drive/file_kind.dart';
import 'package:cloudshare/features/drive/file_row.dart';
import 'package:cloudshare/features/drive/thumbnails.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  test('picks the kind from the file type', () {
    const office = 'application/vnd.openxmlformats-officedocument.';
    expect(FileKind.of('image/png'), FileKind.image);
    expect(FileKind.of('application/pdf'), FileKind.pdf);
    expect(FileKind.of('application/zip'), FileKind.archive);
    expect(
      FileKind.of('${office}wordprocessingml.document'),
      FileKind.document,
    );
    expect(FileKind.of('${office}spreadsheetml.sheet'), FileKind.sheet);
    expect(FileKind.of('application/json'), FileKind.code);
    expect(FileKind.of('application/octet-stream'), FileKind.other);
  });

  testWidgets('a long name stays on one line', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: lightTheme(),
        home: Scaffold(
          body: FileRow(
            file: DriveFile(
              id: 'a1',
              name: '${'very long name ' * 10}.pdf',
              mimeType: 'application/pdf',
              size: 880640,
              createdAt: DateTime.now(),
            ),
          ),
        ),
      ),
    );

    expect(tester.takeException(), isNull);
    expect(find.text('860 KB · Today'), findsOneWidget);
  });

  testWidgets('shows the picture, or the icon if it fails', (tester) async {
    // A tiny real picture, and bytes that aren't one
    final good = base64Decode(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNQOhr3'
      'HwAElwJF/XRl9gAAAABJRU5ErkJggg==',
    );
    for (final (bytes, iconShows) in [(good, false), (Uint8List(4), true)]) {
      final picture = MemoryImage(bytes);
      await tester.pumpWidget(
        ProviderScope(
          key: UniqueKey(),
          overrides: [thumbnailImageProvider.overrideWithValue((_) => picture)],
          child: MaterialApp(
            theme: lightTheme(),
            home: Scaffold(
              body: FileRow(
                file: DriveFile(
                  id: 'a1',
                  name: 'beach.png',
                  mimeType: 'image/png',
                  size: 1,
                  createdAt: DateTime.now(),
                  thumbnailUrl: 'http://localhost:9000/thumb',
                ),
              ),
            ),
          ),
        ),
      );
      // Pictures are decoded outside the test's pretend clock
      await tester.runAsync(
        () => precacheImage(
          picture,
          tester.element(find.byType(FileRow)),
          onError: (_, _) {},
        ),
      );
      await tester.pumpAndSettle();

      expect(
        find.byIcon(LucideIcons.image),
        iconShows ? findsOneWidget : findsNothing,
      );
    }
  });
}
