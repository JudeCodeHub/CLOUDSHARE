import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import 'folder_path.dart';

// "My Drive > University > Semester 2"; the earlier parts can be tapped
class Breadcrumbs extends StatelessWidget implements PreferredSizeWidget {
  const Breadcrumbs({super.key, required this.path, this.onOpen});

  // Null until it has loaded
  final FolderPath? path;
  // Used instead of changing screens; a null id means My Drive
  final void Function(String? folderId)? onOpen;

  @override
  Size get preferredSize => const Size.fromHeight(48);

  // Goes back over the folders in between
  void _back(BuildContext context, int steps) {
    for (var i = 0; i < steps && context.canPop(); i++) {
      context.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final muted = theme.colorScheme.onSurfaceVariant;
    final parents = path?.parents ?? const [];

    Widget link(String name, VoidCallback onPressed) {
      return TextButton(
        onPressed: onPressed,
        style: TextButton.styleFrom(
          foregroundColor: muted,
          minimumSize: const Size(48, 48),
          padding: const EdgeInsets.symmetric(horizontal: 6),
        ),
        child: Text(name, style: theme.textTheme.bodySmall),
      );
    }

    final arrow = Icon(LucideIcons.chevronRight, size: 13, color: muted);

    return SizedBox(
      height: preferredSize.height,
      child: Align(
        alignment: Alignment.centerLeft,
        // Starts at the end, so the folder you are in is always in view
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          reverse: true,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          child: Row(
            children: [
              link(
                'My Drive',
                () => onOpen != null ? onOpen!(null) : context.go(Routes.drive),
              ),
              for (final (index, part) in parents.indexed) ...[
                arrow,
                link(
                  part.name,
                  () => onOpen != null
                      ? onOpen!(part.id)
                      : _back(context, parents.length - index),
                ),
              ],
              if (path != null) ...[
                arrow,
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 6),
                  child: Text(
                    path!.name,
                    style: theme.textTheme.bodySmall?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: theme.colorScheme.onSurface,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
