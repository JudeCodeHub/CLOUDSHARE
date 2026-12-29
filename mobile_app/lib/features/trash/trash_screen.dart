import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_error.dart';
import '../../core/format.dart';
import '../../widgets/fade_in.dart';
import '../../widgets/overlays.dart';
import '../../widgets/state_views.dart';
import '../drive/drive_file.dart';
import '../drive/drive_folder.dart';
import '../drive/file_kind.dart';
import '../drive/folder_look.dart';
import '../drive/thumbnails.dart';
import 'trash_actions.dart';
import 'trash_contents.dart';

// "Deleted today", or "Deleted 12 Dec"
String _deleted(DateTime? date) {
  if (date == null) return 'Deleted';
  final day = formatDate(date);
  final isWord = day == 'Today' || day == 'Yesterday';
  return 'Deleted ${isWord ? day.toLowerCase() : day}';
}

// What was deleted; a folder stands for everything inside it
class TrashScreen extends ConsumerWidget {
  const TrashScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final trash = ref.watch(trashProvider);
    final count =
        (trash.value?.folders.length ?? 0) + (trash.value?.files.length ?? 0);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Trash'),
        actions: [
          if (count > 0)
            TextButton(
              onPressed: () => emptyTrash(context, count),
              style: TextButton.styleFrom(
                foregroundColor: Theme.of(context).colorScheme.error,
              ),
              child: const Text('Empty'),
            ),
        ],
      ),
      body: trash.when(
        skipError: trash.hasValue,
        loading: () => const LoadingView(),
        error: (error, _) =>
            ErrorView.of(error, onRetry: () => ref.invalidate(trashProvider)),
        data: (trash) => FadeIn(
          child: RefreshIndicator(
            onRefresh: () => _refresh(context, ref),
            child: trash.folders.isEmpty && trash.files.isEmpty
                ? _empty()
                : _list(context, trash),
          ),
        ),
      ),
    );
  }

  Future<void> _refresh(BuildContext context, WidgetRef ref) async {
    try {
      ref.invalidate(trashProvider);
      await ref.read(trashProvider.future);
    } on ApiError catch (error) {
      if (context.mounted) showMessage(context, error.message);
    }
  }

  // Fills the screen, so that it can be pulled too
  Widget _empty() {
    return const CustomScrollView(
      physics: AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverFillRemaining(
          hasScrollBody: false,
          child: EmptyView(
            icon: LucideIcons.trash2,
            title: 'Trash is empty',
            message: 'Deleted files and folders appear here.',
          ),
        ),
      ],
    );
  }

  Widget _list(BuildContext context, Trash trash) {
    final theme = Theme.of(context);
    final count = trash.folders.length + trash.files.length;

    // Only the rows on screen are built, however much is in the trash
    return ListView.builder(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.only(bottom: 24),
      itemCount: count + 1,
      itemBuilder: (context, index) {
        if (index == 0) {
          return Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
            child: Text(
              count == 1 ? '1 item' : '$count items',
              style: theme.textTheme.bodySmall,
            ),
          );
        }
        final at = index - 1;
        return at < trash.folders.length
            ? _folder(context, trash.folders[at])
            : _file(context, trash.files[at - trash.folders.length]);
      },
    );
  }

  Widget _folder(BuildContext context, DriveFolder folder) {
    final color = folderColor(folder.color);

    return _row(
      context,
      name: folder.name,
      folderId: folder.id,
      detail: 'Folder · ${_deleted(folder.trashedAt).toLowerCase()}',
      leading: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.12),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(folderIcon(folder.icon), size: 21, color: color),
      ),
    );
  }

  Widget _file(BuildContext context, DriveFile file) {
    return _row(
      context,
      name: file.name,
      fileId: file.id,
      detail: '${formatSize(file.size)} · ${_deleted(file.trashedAt)}',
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
    );
  }

  Future<void> _actions(
    BuildContext context, {
    required String name,
    String? fileId,
    String? folderId,
  }) {
    return showAppSheet<void>(
      context,
      title: name,
      children: [
        Builder(
          builder: (sheet) => ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(LucideIcons.rotateCcw, size: 22),
            title: const Text('Restore'),
            onTap: () {
              Navigator.pop(sheet);
              restoreItem(context, fileId: fileId, folderId: folderId);
            },
          ),
        ),
        Builder(
          builder: (sheet) => ListTile(
            contentPadding: EdgeInsets.zero,
            leading: Icon(
              LucideIcons.trash2,
              size: 22,
              color: Theme.of(sheet).colorScheme.error,
            ),
            title: Text(
              'Delete forever',
              style: TextStyle(color: Theme.of(sheet).colorScheme.error),
            ),
            onTap: () {
              Navigator.pop(sheet);
              deleteForever(
                context,
                name: name,
                fileId: fileId,
                folderId: folderId,
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _row(
    BuildContext context, {
    required String name,
    required String detail,
    required Widget leading,
    String? fileId,
    String? folderId,
  }) {
    final theme = Theme.of(context);

    return ListTile(
      leading: leading,
      title: Text(
        name,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: theme.textTheme.titleMedium,
      ),
      subtitle: Text(detail, style: theme.textTheme.bodySmall),
      contentPadding: const EdgeInsets.only(left: 16, right: 4),
      trailing: IconButton(
        tooltip: 'Restore $name',
        icon: const Icon(LucideIcons.rotateCcw, size: 19),
        onPressed: () =>
            restoreItem(context, fileId: fileId, folderId: folderId),
      ),
      onTap: () =>
          _actions(context, name: name, fileId: fileId, folderId: folderId),
    );
  }
}
