import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_error.dart';
import '../../widgets/overlays.dart';
import 'drive_contents.dart';
import 'new_folder.dart';
import 'picked_file.dart';
import 'upload.dart';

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
      await _upload(context, pickFilesProvider, parentId);
    case _AddChoice.media:
      await _upload(context, pickMediaProvider, parentId);
    case _AddChoice.folder:
      await showNewFolderSheet(context, parentId: parentId);
    case _AddChoice.camera:
      showMessage(context, choice.comingSoon!);
  }
}

// Picks files, then sends them one after another
Future<void> _upload(
  BuildContext context,
  Provider<Future<List<PickedFile>> Function()> picker,
  String? folderId,
) async {
  final container = ProviderScope.containerOf(context);
  final List<PickedFile> files;
  try {
    files = await container.read(picker)();
  } on PlatformException {
    if (context.mounted) showMessage(context, "Couldn't open the picker");
    return;
  }
  if (files.isEmpty) return;

  final upload = container.read(uploadFileProvider);
  var message = files.length == 1
      ? 'Uploaded ${files.single.name}'
      : 'Uploaded ${files.length} files';
  for (final file in files) {
    if (context.mounted) showMessage(context, 'Uploading ${file.name}…');
    try {
      await upload(file, folderId: folderId);
    } on ApiError catch (error) {
      message = "Couldn't upload ${file.name}: ${error.message}";
      break;
    }
  }
  // Every open screen, as folder counts change too
  container.invalidate(driveProvider);
  if (context.mounted) showMessage(context, message);
}
