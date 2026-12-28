import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import '../../widgets/state_views.dart';
import 'drive_contents.dart';

// My Drive; plain rows until the file rows and folder cards are built
class DriveScreen extends ConsumerWidget {
  const DriveScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final drive = ref.watch(driveProvider(null));

    return Scaffold(
      appBar: AppBar(title: const Text('My Drive')),
      body: drive.when(
        loading: () => const LoadingView(),
        error: (error, _) => ErrorView(
          message: '$error',
          onRetry: () => ref.invalidate(driveProvider(null)),
        ),
        data: (contents) => contents.isEmpty
            ? const EmptyView(
                icon: LucideIcons.cloudUpload,
                title: 'Your drive is empty',
                message: 'Tap + to add your first file or folder.',
              )
            : _list(context, contents),
      ),
    );
  }

  Widget _list(BuildContext context, DriveContents contents) {
    return ListView(
      children: [
        for (final folder in contents.folders)
          ListTile(
            leading: const Icon(LucideIcons.folder),
            title: Text(folder.name),
            onTap: () => context.push(Routes.folder),
          ),
        for (final file in contents.files)
          ListTile(
            leading: const Icon(LucideIcons.file),
            title: Text(file.name),
          ),
      ],
    );
  }
}
