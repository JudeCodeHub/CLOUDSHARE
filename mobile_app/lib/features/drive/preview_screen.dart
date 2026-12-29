import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_error.dart';
import '../../core/format.dart';
import '../../widgets/app_button.dart';
import '../../widgets/state_views.dart';
import 'download.dart';
import 'drive_file.dart';
import 'file_kind.dart';
import 'image_preview.dart';
import 'media_preview.dart';
import 'open_with.dart';
import 'pdf_preview.dart';
import 'preview_link.dart';
import 'text_preview.dart';

// SVG is a drawing that Flutter's image widget can't read
bool _isPicture(DriveFile file) =>
    FileKind.of(file.mimeType) == FileKind.image &&
    file.mimeType != 'image/svg+xml';

// Covers the whole app; a picture can be swiped to the others among these
Future<void> openPreview(
  BuildContext context,
  DriveFile file, {
  List<DriveFile> among = const [],
}) {
  final pictures = among.where(_isPicture).toList();
  final index = pictures.indexWhere((other) => other.id == file.id);

  return Navigator.of(context, rootNavigator: true).push(
    MaterialPageRoute<void>(
      builder: (context) => index == -1
          ? PreviewScreen(files: [file])
          : PreviewScreen(files: pictures, initialIndex: index),
    ),
  );
}

// Full screen, one file to a page
class PreviewScreen extends StatefulWidget {
  const PreviewScreen({super.key, required this.files, this.initialIndex = 0});

  final List<DriveFile> files;
  final int initialIndex;

  @override
  State<PreviewScreen> createState() => _PreviewScreenState();
}

class _PreviewScreenState extends State<PreviewScreen> {
  late final _pages = PageController(initialPage: widget.initialIndex);
  late int _index = widget.initialIndex;
  bool _isHeld = false;

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final count = widget.files.length;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          widget.files[_index].name,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
      ),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: PageView.builder(
                controller: _pages,
                // Gets the pictures on both sides ready
                allowImplicitScrolling: true,
                physics: _isHeld ? const NeverScrollableScrollPhysics() : null,
                onPageChanged: (index) => setState(() => _index = index),
                itemCount: count,
                itemBuilder: (context, index) => _FilePreview(
                  file: widget.files[index],
                  onHeld: (isHeld) => setState(() => _isHeld = isHeld),
                ),
              ),
            ),
            if (count > 1)
              Padding(
                padding: const EdgeInsets.all(12),
                child: Text(
                  '${_index + 1} of $count · swipe for more',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ),
            _actions(context, widget.files[_index]),
          ],
        ),
      ),
    );
  }

  // What can be done with the file that is showing
  Widget _actions(BuildContext context, DriveFile file) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
      children: [
        _Action(
          icon: LucideIcons.externalLink,
          label: 'Open with',
          onTap: () => openWith(context, file),
        ),
        _Action(
          icon: LucideIcons.download,
          label: 'Download',
          onTap: () => downloadFile(context, file),
        ),
      ],
    );
  }
}

class _Action extends StatelessWidget {
  const _Action({required this.icon, required this.label, required this.onTap});

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return TextButton(
      onPressed: onTap,
      style: TextButton.styleFrom(
        foregroundColor: Theme.of(context).colorScheme.onSurface,
        minimumSize: const Size(72, 56),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        spacing: 4,
        children: [
          Icon(icon, size: 22),
          Text(label, style: const TextStyle(fontSize: 12)),
        ],
      ),
    );
  }
}

// Each kind of file gets its own viewer here
class _FilePreview extends ConsumerWidget {
  const _FilePreview({required this.file, required this.onHeld});

  final DriveFile file;
  final ValueChanged<bool> onHeld;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final link = ref.watch(previewLinkProvider(file.id));

    return link.when(
      loading: () => const LoadingView(),
      error: (error, _) => _problem(ref, error),
      data: (link) => switch (FileKind.of(file.mimeType)) {
        _ when _isPicture(file) => ImagePreview(
          file: file,
          url: link.previewUrl,
          onHeld: onHeld,
        ),
        FileKind.video => MediaPreview(url: link.previewUrl),
        FileKind.audio => MediaPreview(url: link.previewUrl, isAudio: true),
        FileKind.pdf => PdfPreview(fileId: file.id, url: link.previewUrl),
        _ when isTextFile(file.mimeType) => TextPreview(
          fileId: file.id,
          url: link.previewUrl,
        ),
        _ => _noPreview(context),
      },
    );
  }

  Widget _problem(WidgetRef ref, Object error) {
    final isOffline = error is ApiError && error.isOffline;

    return ErrorView(
      icon: isOffline ? LucideIcons.wifiOff : LucideIcons.circleAlert,
      title: isOffline ? 'No connection' : 'Something went wrong',
      message: isOffline ? 'Check your internet, then try again.' : '$error',
      onRetry: () => ref.invalidate(previewLinkProvider(file.id)),
    );
  }

  // Such as "ZIP · 14 MB"
  Widget _noPreview(BuildContext context) {
    final dot = file.name.lastIndexOf('.');
    final type = dot == -1 ? 'File' : file.name.substring(dot + 1);

    return EmptyView(
      icon: FileKind.of(file.mimeType).icon,
      title: 'No preview for this file',
      message: '${type.toUpperCase()} · ${formatSize(file.size)}',
      action: SizedBox(
        width: double.infinity,
        child: AppButton(
          label: 'Download file',
          icon: LucideIcons.download,
          onPressed: () => downloadFile(context, file),
        ),
      ),
    );
  }
}
