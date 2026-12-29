import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import 'drive_folder.dart';
import 'folder_look.dart';

// One folder in the grid: its icon, name and number of items
class FolderCard extends StatelessWidget {
  const FolderCard({super.key, required this.folder, this.onTap, this.onMore});

  final DriveFolder folder;
  final VoidCallback? onTap;
  // Opens the folder's actions; without it there is no button
  final VoidCallback? onMore;

  // The card's height, which grows with the phone's text size
  static double heightFor(BuildContext context) =>
      MediaQuery.textScalerOf(context).scale(40) + 76;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final color = folderColor(folder.color);
    final count = folder.itemCount;

    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      child: Stack(
        // The whole card stays tappable
        fit: StackFit.passthrough,
        children: [
          InkWell(
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: color.withValues(alpha: 0.12),
                      border: Border.all(color: color.withValues(alpha: 0.25)),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(
                      folderIcon(folder.icon),
                      size: 21,
                      color: color,
                    ),
                  ),
                  const Spacer(),
                  Text(
                    folder.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.titleMedium,
                  ),
                  Text(
                    count == 1 ? '1 item' : '$count items',
                    maxLines: 1,
                    style: theme.textTheme.bodySmall,
                  ),
                ],
              ),
            ),
          ),
          if (onMore != null)
            Positioned(
              top: 4,
              right: 0,
              child: IconButton(
                tooltip: 'More for ${folder.name}',
                icon: const Icon(LucideIcons.ellipsisVertical, size: 18),
                color: theme.colorScheme.onSurfaceVariant,
                onPressed: onMore,
              ),
            ),
        ],
      ),
    );
  }
}
