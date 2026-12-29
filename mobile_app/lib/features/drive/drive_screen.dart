import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import '../../core/api_error.dart';
import '../../widgets/overlays.dart';
import '../../widgets/state_views.dart';
import 'breadcrumbs.dart';
import 'drive_contents.dart';
import 'file_row.dart';
import 'folder_card.dart';
import 'folder_path.dart';

// My Drive or one folder: folder cards, then files
class DriveScreen extends ConsumerWidget {
  const DriveScreen({super.key, this.folderId, this.title});

  // Null in My Drive
  final String? folderId;
  final String? title;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final drive = ref.watch(driveProvider(folderId));
    final id = folderId;
    final path = id == null ? null : ref.watch(folderPathProvider(id)).value;

    return Scaffold(
      appBar: AppBar(
        title: Text(id == null ? 'My Drive' : title ?? path?.name ?? 'Folder'),
        bottom: id == null ? null : Breadcrumbs(path: path),
      ),
      body: drive.when(
        // A failed refresh keeps showing what was already there
        skipError: drive.hasValue,
        loading: () => const LoadingView(),
        error: (error, _) => ErrorView(
          message: '$error',
          onRetry: () {
            ref.invalidate(driveProvider(folderId));
            if (id != null) ref.invalidate(folderPathProvider(id));
          },
        ),
        data: (contents) => RefreshIndicator(
          onRefresh: () => _refresh(context, ref),
          child: contents.isEmpty ? _empty() : _list(context, contents),
        ),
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

  Widget _list(BuildContext context, DriveContents contents) {
    return CustomScrollView(
      // Can be pulled even when everything fits on the screen
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: [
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
              itemBuilder: (context, index) => FolderCard(
                folder: contents.folders[index],
                onTap: () {
                  final folder = contents.folders[index];
                  context.push(Routes.folder(folder.id), extra: folder.name);
                },
              ),
            ),
          ),
        ],
        if (contents.files.isNotEmpty) ...[
          const _Heading('Files'),
          SliverList.builder(
            itemCount: contents.files.length,
            itemBuilder: (context, index) =>
                FileRow(file: contents.files[index]),
          ),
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
