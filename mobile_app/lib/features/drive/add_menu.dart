import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../widgets/overlays.dart';
import 'new_folder.dart';

enum _AddChoice {
  files('Upload files', LucideIcons.upload, 'Uploading files comes soon'),
  media('Photos and videos', LucideIcons.image, 'Uploading photos comes soon'),
  camera('Take a photo', LucideIcons.camera, 'The camera comes soon'),
  folder('New folder', LucideIcons.folderPlus, null);

  const _AddChoice(this.label, this.icon, this.comingSoon);

  final String label;
  final IconData icon;
  // What to say while the choice doesn't work yet
  final String? comingSoon;
}

// What the + button can add to My Drive, or to the folder parentId
Future<void> showAddMenu(BuildContext context, {String? parentId}) async {
  final choice = await showAppSheet<_AddChoice>(
    context,
    title: parentId == null ? 'Add to My Drive' : 'Add to this folder',
    children: [
      for (final choice in _AddChoice.values)
        Builder(
          builder: (context) => ListTile(
            contentPadding: EdgeInsets.zero,
            leading: Icon(choice.icon, size: 22),
            title: Text(
              choice.label,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            onTap: () => Navigator.pop(context, choice),
          ),
        ),
    ],
  );
  if (choice == null || !context.mounted) return;

  if (choice.comingSoon case final message?) {
    showMessage(context, message);
  } else {
    await showNewFolderSheet(context, parentId: parentId);
  }
}
