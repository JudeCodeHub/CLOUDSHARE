import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import '../../widgets/state_views.dart';
import 'drive_contents.dart';
import 'file_row.dart';
import 'folder_card.dart';

// My Drive or one folder: folder cards, then files
class DriveScreen extends ConsumerWidget {
  const DriveScreen({super.key, this.folderId, this.title});

  // Null in My Drive
  final String? folderId;
  final String? title;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final drive = ref.watch(driveProvider(folderId));

    return Scaffold(
      appBar: AppBar(
        title: Text(folderId == null ? 'My Drive' : title ?? 'Folder'),
      ),
      body: drive.when(
        loading: () => const LoadingView(),
        error: (error, _) => ErrorView(
          message: '$error',
          onRetry: () => ref.invalidate(driveProvider(folderId)),
        ),
        data: (contents) => contents.isEmpty
            ? EmptyView(
                icon: LucideIcons.cloudUpload,
                title: folderId == null
                    ? 'Your drive is empty'
                    : 'This folder is empty',
                message: 'Tap + to add your first file or folder.',
              )
            : _list(context, contents),
      ),
    );
  }

  Widget _list(BuildContext context, DriveContents contents) {
    return CustomScrollView(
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
