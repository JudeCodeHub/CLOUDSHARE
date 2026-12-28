import 'package:material_ui/material_ui.dart';

import '../../core/format.dart';
import 'drive_file.dart';
import 'file_kind.dart';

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
      leading: _KindTile(FileKind.of(file.mimeType)),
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
