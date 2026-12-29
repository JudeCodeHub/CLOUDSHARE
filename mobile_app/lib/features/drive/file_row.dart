import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/format.dart';
import 'drive_file.dart';
import 'file_kind.dart';
import 'selection_bars.dart';
import 'thumbnails.dart';

// One file in a list: its icon, name, size and date
class FileRow extends StatelessWidget {
  const FileRow({
    super.key,
    required this.file,
    this.onTap,
    this.onMore,
    this.onLongPress,
    this.isSelected,
    this.detail,
  });

  final DriveFile file;
  final VoidCallback? onTap;
  // Opens the file's actions; without it there is no button
  final VoidCallback? onMore;
  final VoidCallback? onLongPress;
  // Null while not selecting
  final bool? isSelected;
  // Used instead of the size and date
  final String? detail;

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
        detail ?? '${formatSize(file.size)} · ${formatDate(file.createdAt)}',
        style: theme.textTheme.bodySmall,
      ),
      trailing: isSelected != null
          ? Padding(
              padding: const EdgeInsets.only(right: 13),
              child: SelectionMark(isSelected: isSelected!),
            )
          : onMore == null
          ? null
          : IconButton(
              tooltip: 'More for ${file.name}',
              icon: const Icon(LucideIcons.ellipsisVertical, size: 19),
              onPressed: onMore,
            ),
      contentPadding: const EdgeInsets.only(left: 16, right: 4),
      selected: isSelected ?? false,
      selectedTileColor: theme.colorScheme.primaryContainer.withValues(
        alpha: 0.4,
      ),
      selectedColor: theme.colorScheme.onSurface,
      onTap: onTap,
      onLongPress: onLongPress,
    );
  }
}
