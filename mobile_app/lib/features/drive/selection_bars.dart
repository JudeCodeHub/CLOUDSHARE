import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../widgets/overlays.dart';

// "2 selected", with a way out and a way to tick everything
class SelectionAppBar extends StatelessWidget implements PreferredSizeWidget {
  const SelectionAppBar({
    super.key,
    required this.count,
    required this.onClose,
    required this.onSelectAll,
  });

  final int count;
  final VoidCallback onClose;
  final VoidCallback onSelectAll;

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight);

  @override
  Widget build(BuildContext context) {
    return AppBar(
      leading: IconButton(
        tooltip: 'Stop selecting',
        icon: const Icon(LucideIcons.x),
        onPressed: onClose,
      ),
      title: Text('$count selected'),
      actions: [
        IconButton(
          tooltip: 'Select all',
          icon: const Icon(LucideIcons.listChecks),
          onPressed: onSelectAll,
        ),
      ],
    );
  }
}

// What can be done with the ticked items; replaces the tabs
class SelectionActions extends StatelessWidget {
  const SelectionActions({
    super.key,
    required this.onMove,
    required this.onTrash,
  });

  final VoidCallback onMove;
  final VoidCallback onTrash;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final actions = [
      (LucideIcons.folderInput, 'Move', onMove),
      (
        LucideIcons.download,
        'Download',
        () => showMessage(context, 'ZIP download comes soon'),
      ),
      (LucideIcons.trash2, 'Trash', onTrash),
    ];

    return DecoratedBox(
      decoration: BoxDecoration(
        border: Border(top: BorderSide(color: theme.dividerColor)),
      ),
      child: SafeArea(
        child: Row(
          children: [
            for (final (icon, label, onTap) in actions)
              Expanded(
                child: InkWell(
                  onTap: onTap,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      spacing: 4,
                      children: [
                        Icon(icon, size: 22),
                        Text(label, style: theme.textTheme.labelMedium),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

// The tick shown on each item while selecting
class SelectionMark extends StatelessWidget {
  const SelectionMark({super.key, required this.isSelected});

  final bool isSelected;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;

    return Semantics(
      checked: isSelected,
      child: Icon(
        isSelected ? LucideIcons.circleCheck : LucideIcons.circle,
        size: 22,
        color: isSelected ? colors.primary : colors.onSurfaceVariant,
      ),
    );
  }
}
