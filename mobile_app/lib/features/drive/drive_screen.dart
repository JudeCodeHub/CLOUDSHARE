import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import '../../core/api_error.dart';
import '../../widgets/app_button.dart';
import '../../widgets/overlays.dart';
import '../../widgets/state_views.dart';
import 'breadcrumbs.dart';
import 'download.dart';
import 'drive_contents.dart';
import 'drive_folder.dart';
import 'drive_skeleton.dart';
import 'file_row.dart';
import 'file_tile.dart';
import 'folder_card.dart';
import 'folder_path.dart';
import 'item_actions.dart';
import 'move_items.dart';
import 'preview_screen.dart';
import 'search_bar.dart';
import 'selection.dart';
import 'selection_bars.dart';
import 'sort_order.dart';
import 'trash_items.dart';
import 'view_choice.dart';

// My Drive or one folder: folder cards, then files as rows or tiles
class DriveScreen extends ConsumerWidget {
  const DriveScreen({super.key, this.folderId, this.title});

  // Null in My Drive
  final String? folderId;
  final String? title;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final drive = ref.watch(driveProvider(folderId));
    final id = folderId;
    final folder = id == null ? null : ref.watch(folderPathProvider(id));
    final path = folder?.value;
    final error = folder?.error;
    // Deleted or moved to Trash, perhaps on another device
    final isGone = error is ApiError && error.status == 404;
    final selection = _selection(ref);
    final choice = ref.read(selectionProvider.notifier);

    final screen = Scaffold(
      appBar: selection != null
          ? SelectionAppBar(
              count: selection.files.length + selection.folders.length,
              onClose: choice.clear,
              onSelectAll: () => choice.toggleAll(
                folderId,
                files: {...?drive.value?.files.map((file) => file.id)},
                folders: {...?drive.value?.folders.map((folder) => folder.id)},
              ),
            )
          : AppBar(
              title: id == null
                  ? const HomeSearchBar()
                  : Text(title ?? path?.name ?? 'Folder'),
              titleSpacing: id == null ? 16 : null,
              toolbarHeight: id == null ? 64 : null,
              actions: [
                if (id != null)
                  IconButton(
                    tooltip: 'Search',
                    icon: const Icon(LucideIcons.search),
                    onPressed: () => context.push(Routes.search),
                  ),
              ],
              bottom: id == null || isGone ? null : Breadcrumbs(path: path),
            ),
      bottomNavigationBar: selection == null
          ? null
          : _actions(context, ref, selection, choice),
      body: isGone
          ? _gone(context)
          : drive.when(
              // A failed refresh keeps showing what was already there
              skipError: drive.hasValue,
              loading: () => const DriveSkeleton(),
              error: (error, _) => _problem(ref, error),
              data: (contents) => RefreshIndicator(
                onRefresh: () => _refresh(context, ref),
                child: contents.isEmpty
                    ? _empty()
                    : NotificationListener<ScrollNotification>(
                        onNotification: (scroll) {
                          // Asks for more before the end is reached
                          if (scroll.metrics.extentAfter < 600 &&
                              contents.problem == null) {
                            ref
                                .read(driveProvider(folderId).notifier)
                                .loadMore();
                          }
                          return false;
                        },
                        child: _list(context, ref, contents),
                      ),
              ),
            ),
    );

    // Back stops selecting before it leaves the folder
    return PopScope(
      canPop: selection == null,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) choice.clear();
      },
      child: screen,
    );
  }

  // The selection ends as soon as its items are on their way
  Widget _actions(
    BuildContext context,
    WidgetRef ref,
    Selection selection,
    SelectionChoice choice,
  ) {
    final count = selection.files.length + selection.folders.length;

    return SelectionActions(
      onMove: () => moveItems(
        context,
        title: count == 1 ? 'Move 1 item' : 'Move $count items',
        from: folderId,
        fileIds: selection.files,
        folderIds: selection.folders,
        onChosen: choice.clear,
      ),
      onDownload: () {
        // One file on its own doesn't need a ZIP
        final only = count == 1 ? selection.files.firstOrNull : null;
        final file = ref
            .read(driveProvider(folderId))
            .value
            ?.files
            .where((file) => file.id == only)
            .firstOrNull;
        file != null
            ? downloadFile(context, file)
            : downloadZip(
                context,
                fileIds: selection.files,
                folderIds: selection.folders,
              );
        choice.clear();
      },
      onTrash: () {
        trashItems(
          context,
          fileIds: selection.files,
          folderIds: selection.folders,
        );
        choice.clear();
      },
    );
  }

  // Only if it was made on this screen
  Selection? _selection(WidgetRef ref) {
    final selection = ref.watch(selectionProvider);
    return selection?.folderId == folderId ? selection : null;
  }

  Widget _problem(WidgetRef ref, Object error) {
    final id = folderId;
    final isOffline = error is ApiError && error.isOffline;

    return ErrorView(
      icon: isOffline ? LucideIcons.wifiOff : LucideIcons.circleAlert,
      title: isOffline ? 'No connection' : 'Something went wrong',
      message: isOffline ? 'Check your internet, then try again.' : '$error',
      onRetry: () {
        ref.invalidate(driveProvider(id));
        if (id != null) ref.invalidate(folderPathProvider(id));
      },
    );
  }

  Widget _gone(BuildContext context) {
    return EmptyView(
      icon: LucideIcons.folderX,
      title: 'Folder not found',
      message: 'It was deleted or moved to Trash.',
      action: SizedBox(
        width: double.infinity,
        child: AppButton(
          label: 'Back to My Drive',
          icon: LucideIcons.arrowLeft,
          onPressed: () => context.go(Routes.drive),
        ),
      ),
    );
  }

  // The sort order on the left, grid or list on the right
  Widget _toolbar(BuildContext context, WidgetRef ref, bool isGrid) {
    final sort = ref.watch(sortChoiceProvider);

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          TextButton.icon(
            onPressed: () => _chooseSort(context, ref, sort),
            style: TextButton.styleFrom(
              foregroundColor: Theme.of(context).colorScheme.onSurfaceVariant,
              minimumSize: const Size(48, 48),
            ),
            icon: const Icon(LucideIcons.arrowUpDown, size: 15),
            label: Text(sort.shortLabel),
          ),
          IconButton(
            tooltip: isGrid ? 'Show as list' : 'Show as grid',
            icon: Icon(
              isGrid ? LucideIcons.list : LucideIcons.layoutGrid,
              size: 19,
            ),
            onPressed: () => ref.read(gridChoiceProvider.notifier).toggle(),
          ),
        ],
      ),
    );
  }

  Future<void> _chooseSort(
    BuildContext context,
    WidgetRef ref,
    SortOrder current,
  ) async {
    final choice = ref.read(sortChoiceProvider.notifier);
    await showAppSheet<void>(
      context,
      title: 'Sort by',
      children: [
        for (final order in SortOrder.values)
          Builder(
            builder: (context) => ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(order.label),
              selected: order == current,
              trailing: order == current
                  ? const Icon(LucideIcons.check, size: 20)
                  : null,
              onTap: () {
                Navigator.pop(context);
                choice.choose(order);
              },
            ),
          ),
      ],
    );
  }

  Widget _rows(WidgetRef ref, DriveContents contents) {
    final selection = _selection(ref);
    final choice = ref.read(selectionProvider.notifier);

    return SliverList.builder(
      // One extra row under the files while there are more
      itemCount: contents.files.length + (contents.hasMore ? 1 : 0),
      itemBuilder: (context, index) => index < contents.files.length
          ? _row(context, contents, index, selection, choice)
          : _more(ref, contents),
    );
  }

  Widget _card(
    BuildContext context,
    DriveFolder folder,
    Selection? selection,
    SelectionChoice choice,
  ) {
    void tick() => choice.toggle(folderId, folder: folder.id);

    return FolderCard(
      folder: folder,
      isSelected: selection?.folders.contains(folder.id),
      onMore: () => showFolderActions(context, folder),
      onTap: selection != null
          ? tick
          : () => context.push(Routes.folder(folder.id), extra: folder.name),
      onLongPress: tick,
    );
  }

  Widget _row(
    BuildContext context,
    DriveContents contents,
    int index,
    Selection? selection,
    SelectionChoice choice,
  ) {
    final file = contents.files[index];
    void tick() => choice.toggle(folderId, fileId: file.id);

    return FileRow(
      file: file,
      isSelected: selection?.files.contains(file.id),
      onMore: () => showFileActions(context, file),
      onTap: selection != null
          ? tick
          : () => openPreview(context, file, among: contents.files),
      onLongPress: tick,
    );
  }

  Widget _tile(
    BuildContext context,
    DriveContents contents,
    int index,
    Selection? selection,
    SelectionChoice choice,
  ) {
    final file = contents.files[index];
    void tick() => choice.toggle(folderId, fileId: file.id);

    return FileTile(
      file: file,
      isSelected: selection?.files.contains(file.id),
      onMore: () => showFileActions(context, file),
      onTap: selection != null
          ? tick
          : () => openPreview(context, file, among: contents.files),
      onLongPress: tick,
    );
  }

  List<Widget> _tiles(
    BuildContext context,
    WidgetRef ref,
    DriveContents contents,
  ) {
    return [
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        sliver: SliverGrid.builder(
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2,
            mainAxisSpacing: 10,
            crossAxisSpacing: 10,
            mainAxisExtent: FileTile.heightFor(context),
          ),
          itemCount: contents.files.length,
          itemBuilder: (context, index) => _tile(
            context,
            contents,
            index,
            _selection(ref),
            ref.read(selectionProvider.notifier),
          ),
        ),
      ),
      if (contents.hasMore) SliverToBoxAdapter(child: _more(ref, contents)),
    ];
  }

  // Under the last file while there are more to come
  Widget _more(WidgetRef ref, DriveContents contents) {
    final problem = contents.problem;
    // Empty until scrolling asks for more, so nothing spins off screen
    if (problem == null && !contents.isLoadingMore) {
      return const SizedBox(height: 68);
    }

    return Padding(
      padding: const EdgeInsets.all(16),
      child: problem == null
          ? const LoadingView()
          : Column(
              spacing: 8,
              children: [
                Text(problem.message, textAlign: TextAlign.center),
                TextButton(
                  onPressed: () =>
                      ref.read(driveProvider(folderId).notifier).loadMore(),
                  child: const Text('Try again'),
                ),
              ],
            ),
    );
  }

  Future<void> _refresh(BuildContext context, WidgetRef ref) async {
    final id = folderId;
    // The folder may have been renamed or moved
    if (id != null) ref.invalidate(folderPathProvider(id));
    try {
      ref.invalidate(driveProvider(id));
      await ref.read(driveProvider(id).future);
    } on ApiError catch (error) {
      if (context.mounted) showMessage(context, error.message);
    }
  }

  // Fills the screen, so that it can be pulled too
  Widget _empty() {
    return CustomScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverFillRemaining(
          hasScrollBody: false,
          child: EmptyView(
            icon: LucideIcons.cloudUpload,
            title: folderId == null
                ? 'Your drive is empty'
                : 'This folder is empty',
            message: 'Tap + to add your first file or folder.',
          ),
        ),
      ],
    );
  }

  Widget _list(BuildContext context, WidgetRef ref, DriveContents contents) {
    final isGrid = ref.watch(gridChoiceProvider);

    return CustomScrollView(
      // Can be pulled even when everything fits on the screen
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverToBoxAdapter(child: _toolbar(context, ref, isGrid)),
        if (contents.folders.isNotEmpty) ...[
          const _Heading('Folders'),
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            sliver: SliverGrid.builder(
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                mainAxisSpacing: 10,
                crossAxisSpacing: 10,
                mainAxisExtent: FolderCard.heightFor(context),
              ),
              itemCount: contents.folders.length,
              itemBuilder: (context, index) => _card(
                context,
                contents.folders[index],
                _selection(ref),
                ref.read(selectionProvider.notifier),
              ),
            ),
          ),
        ],
        if (contents.files.isNotEmpty) ...[
          const _Heading('Files'),
          if (isGrid)
            ..._tiles(context, ref, contents)
          else
            _rows(ref, contents),
        ],
        // Room to scroll the last item above the + button
        const SliverPadding(padding: EdgeInsets.only(bottom: 88)),
      ],
    );
  }
}

class _Heading extends StatelessWidget {
  const _Heading(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return SliverToBoxAdapter(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
        child: Semantics(
          header: true,
          child: Text(
            text,
            style: theme.textTheme.bodySmall?.copyWith(
              fontSize: 13,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ),
    );
  }
}
