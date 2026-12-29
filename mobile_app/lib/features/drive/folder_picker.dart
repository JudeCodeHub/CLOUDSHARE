import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../widgets/app_button.dart';
import '../../widgets/state_views.dart';
import 'breadcrumbs.dart';
import 'drive_contents.dart';
import 'drive_folder.dart';
import 'folder_look.dart';
import 'folder_path.dart';
import 'new_folder.dart';

// The folder that was chosen; a null id means My Drive
typedef ChosenFolder = ({String? id});

// Null if it was closed without choosing.
// "from" is where the items are now, and "hidden" the folders being moved.
Future<ChosenFolder?> pickFolder(
  BuildContext context, {
  required String title,
  String? from,
  Set<String> hidden = const {},
}) {
  return Navigator.of(context, rootNavigator: true).push<ChosenFolder>(
    MaterialPageRoute(
      fullscreenDialog: true,
      builder: (context) =>
          _FolderPicker(title: title, from: from, hidden: hidden),
    ),
  );
}

class _FolderPicker extends ConsumerStatefulWidget {
  const _FolderPicker({
    required this.title,
    required this.from,
    required this.hidden,
  });

  final String title;
  final String? from;
  final Set<String> hidden;

  @override
  ConsumerState<_FolderPicker> createState() => _FolderPickerState();
}

class _FolderPickerState extends ConsumerState<_FolderPicker> {
  late String? _folderId = widget.from;

  void _open(String? folderId) => setState(() => _folderId = folderId);

  @override
  Widget build(BuildContext context) {
    final id = _folderId;
    final path = id == null ? null : ref.watch(folderPathProvider(id)).value;
    final drive = ref.watch(driveProvider(id));

    return PopScope(
      // The back button goes up a folder first
      canPop: id == null,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _open(path?.parents.lastOrNull?.id);
      },
      child: Scaffold(
        appBar: AppBar(
          leading: IconButton(
            tooltip: 'Close',
            icon: const Icon(LucideIcons.x),
            onPressed: () => Navigator.pop(context),
          ),
          title: Text(widget.title),
          actions: [
            IconButton(
              tooltip: 'New folder',
              icon: const Icon(LucideIcons.folderPlus),
              onPressed: () => showNewFolderSheet(context, parentId: id),
            ),
          ],
          bottom: Breadcrumbs(path: path, onOpen: _open),
        ),
        body: drive.when(
          skipError: drive.hasValue,
          loading: () => const LoadingView(),
          error: (error, _) => ErrorView(
            message: '$error',
            onRetry: () => ref.invalidate(driveProvider(id)),
          ),
          data: (contents) => _list([
            for (final folder in contents.folders)
              if (!widget.hidden.contains(folder.id)) folder,
          ]),
        ),
        bottomNavigationBar: SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: AppButton(
              label: 'Move here',
              // There is nothing to move while still where it started
              onPressed: id == widget.from
                  ? null
                  : () => Navigator.pop<ChosenFolder>(context, (id: id)),
            ),
          ),
        ),
      ),
    );
  }

  Widget _list(List<DriveFolder> folders) {
    if (folders.isEmpty) {
      return const Center(child: Text('No folders here'));
    }
    return ListView.builder(
      itemCount: folders.length,
      itemBuilder: (context, index) {
        final folder = folders[index];
        return ListTile(
          leading: Icon(
            folderIcon(folder.icon),
            color: folderColor(folder.color),
          ),
          title: Text(folder.name, overflow: TextOverflow.ellipsis),
          trailing: const Icon(LucideIcons.chevronRight, size: 18),
          onTap: () => _open(folder.id),
        );
      },
    );
  }
}
