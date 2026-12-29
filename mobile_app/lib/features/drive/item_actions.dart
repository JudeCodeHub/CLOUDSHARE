import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/format.dart';
import '../../widgets/overlays.dart';
import 'download.dart';
import 'drive_file.dart';
import 'drive_folder.dart';
import 'folder_picker.dart';
import 'item_details.dart';
import 'new_folder.dart';
import 'rename_file.dart';

enum _ItemAction {
  share('Share', LucideIcons.share2, 'Sharing comes soon'),
  download('Download', LucideIcons.download),
  rename('Rename', LucideIcons.pencil),
  move('Move', LucideIcons.folderInput),
  details('Details', LucideIcons.info),
  trash('Move to Trash', LucideIcons.trash2, 'Trash comes soon');

  const _ItemAction(this.label, this.icon, [this.comingSoon]);

  final String label;
  final IconData icon;
  // What to say while the action doesn't work yet
  final String? comingSoon;
}

Future<void> showFileActions(BuildContext context, DriveFile file) async {
  final action = await _choose(
    context,
    name: file.name,
    detail: '${formatSize(file.size)} · ${formatDate(file.createdAt)}',
    actions: _ItemAction.values,
  );
  if (action == null || !context.mounted) return;

  if (action.comingSoon case final message?) {
    showMessage(context, message);
  } else if (action == _ItemAction.details) {
    await showFileDetails(context, file);
  } else if (action == _ItemAction.rename) {
    await showRenameFile(context, file);
  } else if (action == _ItemAction.move) {
    await _chooseTarget(context, name: file.name, from: file.folderId);
  } else {
    await downloadFile(context, file);
  }
}

Future<void> showFolderActions(BuildContext context, DriveFolder folder) async {
  final count = folder.itemCount;
  final action = await _choose(
    context,
    name: folder.name,
    detail: count == 1 ? '1 item' : '$count items',
    // A folder is downloaded as a ZIP, which comes later
    actions: [
      for (final action in _ItemAction.values)
        if (action != _ItemAction.download) action,
    ],
  );
  if (action == null || !context.mounted) return;

  if (action == _ItemAction.details) {
    await showFolderDetails(context, folder);
  } else if (action == _ItemAction.rename) {
    await showEditFolderSheet(context, folder);
  } else if (action == _ItemAction.move) {
    await _chooseTarget(
      context,
      name: folder.name,
      from: folder.parentId,
      // A folder can't go inside itself
      hidden: {folder.id},
    );
  } else if (action.comingSoon case final message?) {
    showMessage(context, message);
  }
}

Future<void> _chooseTarget(
  BuildContext context, {
  required String name,
  required String? from,
  Set<String> hidden = const {},
}) async {
  final target = await pickFolder(
    context,
    title: 'Move $name',
    from: from,
    hidden: hidden,
  );
  if (target != null && context.mounted) {
    showMessage(context, 'Moving comes soon');
  }
}

Future<_ItemAction?> _choose(
  BuildContext context, {
  required String name,
  required String detail,
  required List<_ItemAction> actions,
}) {
  return showAppSheet<_ItemAction>(
    context,
    title: name,
    children: [
      Builder(
        builder: (context) {
          final theme = Theme.of(context);

          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(detail, style: theme.textTheme.bodySmall),
              const Divider(height: 16),
              for (final action in actions) _tile(context, theme, action),
            ],
          );
        },
      ),
    ],
  );
}

Widget _tile(BuildContext context, ThemeData theme, _ItemAction action) {
  final color = action == _ItemAction.trash
      ? theme.colorScheme.error
      : theme.colorScheme.onSurface;

  return ListTile(
    contentPadding: EdgeInsets.zero,
    leading: Icon(action.icon, size: 22, color: color),
    title: Text(
      action.label,
      style: theme.textTheme.titleMedium?.copyWith(color: color),
    ),
    onTap: () => Navigator.pop(context, action),
  );
}
