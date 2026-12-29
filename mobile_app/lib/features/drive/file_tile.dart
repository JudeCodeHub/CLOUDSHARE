import 'dart:math';

import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import 'drive_file.dart';
import 'file_kind.dart';
import 'selection_bars.dart';
import 'thumbnails.dart';

// One file in the grid: its picture or type icon, with the name under it
class FileTile extends StatelessWidget {
  const FileTile({
    super.key,
    required this.file,
    this.onTap,
    this.onMore,
    this.onLongPress,
    this.isSelected,
  });

  final DriveFile file;
  final VoidCallback? onTap;
  // Opens the file's actions; without it there is no button
  final VoidCallback? onMore;
  final VoidCallback? onLongPress;
  // Null while not selecting
  final bool? isSelected;

  static const _pictureHeight = 96.0;

  // The tile's height, which grows with the phone's text size
  static double heightFor(BuildContext context) =>
      // Never less than a finger needs for the button beside the name
      max(48, MediaQuery.textScalerOf(context).scale(20) + 22) + _pictureHeight;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final kind = FileKind.of(file.mimeType);

    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        onLongPress: onLongPress,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SizedBox(
              height: _pictureHeight,
              child: ColoredBox(
                color: theme.colorScheme.surfaceContainerHighest,
                child: Thumbnail(
                  file: file,
                  fallback: Center(
                    child: Icon(kind.icon, size: 34, color: kind.color),
                  ),
                ),
              ),
            ),
            Expanded(
              child: Row(
                children: [
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.only(left: 11),
                      child: Text(
                        file.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.titleMedium?.copyWith(
                          fontSize: 13,
                        ),
                      ),
                    ),
                  ),
                  if (isSelected case final selected?)
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      child: SelectionMark(isSelected: selected),
                    )
                  else if (onMore != null)
                    IconButton(
                      tooltip: 'More for ${file.name}',
                      icon: const Icon(LucideIcons.ellipsisVertical, size: 18),
                      onPressed: onMore,
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
