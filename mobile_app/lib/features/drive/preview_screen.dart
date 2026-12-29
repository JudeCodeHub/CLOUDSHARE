import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_error.dart';
import '../../core/format.dart';
import '../../widgets/state_views.dart';
import 'drive_file.dart';
import 'file_kind.dart';
import 'image_preview.dart';
import 'preview_link.dart';

// Covers the whole app, with the bottom bar too
Future<void> openPreview(BuildContext context, DriveFile file) {
  return Navigator.of(context, rootNavigator: true).push(
    MaterialPageRoute<void>(builder: (context) => PreviewScreen(file: file)),
  );
}

// One file, full screen; each kind of file gets its own viewer here
class PreviewScreen extends ConsumerWidget {
  const PreviewScreen({super.key, required this.file});

  final DriveFile file;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final link = ref.watch(previewLinkProvider(file.id));

    return Scaffold(
      appBar: AppBar(
        title: Text(file.name, maxLines: 1, overflow: TextOverflow.ellipsis),
      ),
      body: link.when(
        loading: () => const LoadingView(),
        error: (error, _) => _problem(ref, error),
        data: (link) => switch (FileKind.of(file.mimeType)) {
          // SVG is a drawing that Flutter's image widget can't read
          FileKind.image when file.mimeType != 'image/svg+xml' => ImagePreview(
            file: file,
            url: link.previewUrl,
          ),
          _ => _noPreview(),
        },
      ),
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
  Widget _noPreview() {
    final dot = file.name.lastIndexOf('.');
    final type = dot == -1 ? 'File' : file.name.substring(dot + 1);

    return EmptyView(
      icon: FileKind.of(file.mimeType).icon,
      title: 'No preview for this file',
      message: '${type.toUpperCase()} · ${formatSize(file.size)}',
    );
  }
}
