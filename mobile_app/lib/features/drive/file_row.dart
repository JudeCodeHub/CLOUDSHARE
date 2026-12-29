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
      leading: ClipRRect(
        borderRadius: BorderRadius.circular(10),
        child: SizedBox.square(
          dimension: 40,
          child: Thumbnail(
            file: file,
            fallback: KindTile(FileKind.of(file.mimeType)),
          ),
        ),
      ),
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
