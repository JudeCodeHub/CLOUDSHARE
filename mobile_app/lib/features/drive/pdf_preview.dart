import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:pdfrx/pdfrx.dart';

import '../../widgets/state_views.dart';
import 'preview_file.dart';

// Draws the pages of a PDF, and says which page is showing
typedef PdfPages = Widget Function(
  String path,
  void Function(int page, int count) onPage,
);

final pdfPagesProvider = Provider<PdfPages>((ref) {
  return (path, onPage) {
    var count = 0;
    return Builder(
      builder: (context) => PdfViewer.file(
        path,
        params: PdfViewerParams(
          backgroundColor: Theme.of(context)
              .colorScheme
              .surfaceContainerHighest,
          onViewerReady: (document, controller) {
            count = document.pages.length;
            onPage(controller.pageNumber ?? 1, count);
          },
          onPageChanged: (page) {
            if (page != null && count > 0) onPage(page, count);
          },
          errorBannerBuilder: (context, error, stackTrace, document) =>
              const EmptyView(
                icon: LucideIcons.fileX,
                title: "Couldn't show this PDF",
                message: 'It may be damaged or locked with a password.',
              ),
        ),
      ),
    );
  };
});

// Downloads a PDF once, then shows it with the page number under it
class PdfPreview extends ConsumerStatefulWidget {
  const PdfPreview({super.key, required this.fileId, required this.url});

  final String fileId;
  final String url;

  @override
  ConsumerState<PdfPreview> createState() => _PdfPreviewState();
}

class _PdfPreviewState extends ConsumerState<PdfPreview> {
  late Future<String> _path = _download();
  String? _page;

  Future<String> _download() =>
      ref.read(previewDownloadProvider)(widget.fileId, widget.url);

  void _showPage(int page, int count) {
    if (mounted) setState(() => _page = 'Page $page of $count');
  }

  @override
  Widget build(BuildContext context) {
    final pages = ref.watch(pdfPagesProvider);

    return FutureBuilder(
      future: _path,
      builder: (context, snapshot) {
        if (snapshot.connectionState != ConnectionState.done) {
          return const LoadingView();
        }
        final path = snapshot.data;
        if (path == null) {
          return ErrorView(
            title: "Couldn't load this PDF",
            message: 'Check your internet, then try again.',
            onRetry: () => setState(() {
              _path = _download();
            }),
          );
        }
        return Column(
          children: [
            Expanded(child: pages(path, _showPage)),
            if (_page case final page?)
              Padding(
                padding: const EdgeInsets.all(12),
                child: Text(page, style: Theme.of(context).textTheme.bodySmall),
              ),
          ],
        );
      },
    );
  }
}
