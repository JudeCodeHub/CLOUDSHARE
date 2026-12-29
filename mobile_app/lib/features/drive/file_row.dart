import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/format.dart';
import 'drive_file.dart';
import 'file_kind.dart';
import 'thumbnails.dart';

// One file in a list: its icon, name, size and date
class FileRow extends StatelessWidget {
  const FileRow({super.key, required this.file, this.onTap});

  final DriveFile file;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return ListTile(
      shape: Border(
        bottom: BorderSide(color: theme.colorScheme.outlineVariant),
      ),
      leading: _Leading(file),
      title: Text(
        file.name,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: theme.textTheme.titleMedium,
      ),
      subtitle: Text(
        '${formatSize(file.size)} · ${formatDate(file.createdAt)}',
        style: theme.textTheme.bodySmall,
      ),
      onTap: onTap,
    );
  }
}

// The picture itself when there is one, otherwise the icon of its type
class _Leading extends ConsumerWidget {
  const _Leading(this.file);

  final DriveFile file;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final icon = _KindTile(FileKind.of(file.mimeType));
    if (file.thumbnailUrl == null) return icon;

    return ClipRRect(
      borderRadius: BorderRadius.circular(10),
      child: Image(
        image: ref.watch(thumbnailImageProvider)(file),
        width: 40,
        height: 40,
        fit: BoxFit.cover,
        // The icon stands in until the picture is there, and if it fails
        frameBuilder: (context, child, frame, wasLoaded) =>
            wasLoaded || frame != null ? child : icon,
        errorBuilder: (context, error, stackTrace) => icon,
      ),
    );
  }
}

class _KindTile extends StatelessWidget {
  const _KindTile(this.kind);

  final FileKind kind;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 40,
      height: 40,
      decoration: BoxDecoration(
        color: kind.color.withValues(alpha: 0.12),
        border: Border.all(color: kind.color.withValues(alpha: 0.25)),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Icon(kind.icon, size: 20, color: kind.color),
    );
  }
}
