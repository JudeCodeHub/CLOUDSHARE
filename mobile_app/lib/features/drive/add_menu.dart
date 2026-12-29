import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../widgets/overlays.dart';
import 'new_folder.dart';
import 'picked_file.dart';

enum _AddChoice {
  files('Upload files', LucideIcons.upload),
  media('Photos and videos', LucideIcons.image, 'Uploading photos comes soon'),
  camera('Take a photo', LucideIcons.camera, 'The camera comes soon'),
  folder('New folder', LucideIcons.folderPlus);

  const _AddChoice(this.label, this.icon, [this.comingSoon]);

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

  switch (choice) {
    case _AddChoice.files:
      await _pick(context, pickFilesProvider);
    case _AddChoice.media:
      await _pick(context, pickMediaProvider);
    case _AddChoice.folder:
      await showNewFolderSheet(context, parentId: parentId);
    case _AddChoice.camera:
      showMessage(context, choice.comingSoon!);
  }
}

Future<void> _pick(
  BuildContext context,
  Provider<Future<List<PickedFile>> Function()> picker,
) async {
  final pick = ProviderScope.containerOf(context).read(picker);
  try {
    final files = await pick();
    if (files.isEmpty || !context.mounted) return;
    final what = files.length == 1
        ? files.single.name
        : '${files.length} files';
    showMessage(context, 'Picked $what. Uploading comes soon');
  } on PlatformException {
    if (context.mounted) showMessage(context, "Couldn't open the picker");
  }
}
