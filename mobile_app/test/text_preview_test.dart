import 'dart:io';

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/features/drive/preview_file.dart';
import 'package:cloudshare/features/drive/text_preview.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  test('knows which files are text', () {
    expect(isTextFile('text/plain'), isTrue);
    expect(isTextFile('application/json'), isTrue);
    expect(isTextFile('application/zip'), isFalse);
  });

  test('reads only the start of a big file, in short lines', () async {
    final folder = await Directory.systemTemp.createTemp();
    addTearDown(() => folder.delete(recursive: true));
    final file = await File('${folder.path}/a.txt')
        .writeAsString('one\n${'x' * maxTextBytes}');

    final text = await readTextPart(file.path);

    expect(text.isCut, isTrue);
    expect(text.lines.first, 'one');
    expect(text.lines[1], 'x' * 1000);
  });

  testWidgets('shows the lines and says when there is more', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          previewDownloadProvider.overrideWithValue((_, _) async => 'a.txt'),
          textReaderProvider.overrideWithValue(
            (_) async => (lines: ['Hello', 'World'], isCut: true),
          ),
        ],
        child: MaterialApp(
          theme: lightTheme(),
          home: const Scaffold(
            body: TextPreview(fileId: 'a1', url: 'u'),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Hello'), findsOneWidget);
    expect(find.text('Only the first 512 KB is shown.'), findsOneWidget);
  });
}
