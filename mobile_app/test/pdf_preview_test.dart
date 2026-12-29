import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/features/drive/pdf_preview.dart';
import 'package:cloudshare/features/drive/preview_file.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

Future<void> _open(WidgetTester tester, PreviewDownload download) async {
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        previewDownloadProvider.overrideWithValue(download),
        // The real viewer needs the phone
        pdfPagesProvider.overrideWithValue(
          (path, onPage) =>
              TextButton(onPressed: () => onPage(2, 12), child: Text(path)),
        ),
      ],
      child: MaterialApp(
        theme: lightTheme(),
        home: const Scaffold(
          body: PdfPreview(fileId: 'a1', url: 'u'),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('shows the pages and which one is open', (tester) async {
    await _open(tester, (id, url) async => '/cache/$id.pdf');

    await tester.tap(find.text('/cache/a1.pdf'));
    await tester.pump();
    expect(find.text('Page 2 of 12'), findsOneWidget);
  });

  testWidgets('can try the download again', (tester) async {
    var isOffline = true;
    await _open(tester, (id, url) async {
      if (isOffline) throw Exception('offline');
      return '/cache/a.pdf';
    });
    expect(find.text("Couldn't load this PDF"), findsOneWidget);

    isOffline = false;
    await tester.tap(find.text('Try again'));
    await tester.pumpAndSettle();
    expect(find.text('/cache/a.pdf'), findsOneWidget);
  });
}
