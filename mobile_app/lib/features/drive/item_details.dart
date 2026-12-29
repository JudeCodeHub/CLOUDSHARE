import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/format.dart';
import '../../widgets/overlays.dart';
import 'drive_file.dart';
import 'drive_folder.dart';
import 'folder_path.dart';

Future<void> showFileDetails(BuildContext context, DriveFile file) {
  final dot = file.name.lastIndexOf('.');
  final type = dot == -1
      ? 'File'
      : '${file.name.substring(dot + 1).toUpperCase()} file';

  return showAppSheet<void>(
    context,
    title: 'Details',
    children: [
      _Detail('Name', Text(file.name)),
      _Detail('Type', Text(type)),
      _Detail('Size', Text(formatSize(file.size))),
      _Detail('Location', _Location(file.folderId)),
      _Detail('Added', Text(formatDateTime(file.createdAt))),
    ],
  );
}

Future<void> showFolderDetails(BuildContext context, DriveFolder folder) {
  final count = folder.itemCount;

  return showAppSheet<void>(
    context,
    title: 'Details',
    children: [
      _Detail('Name', Text(folder.name)),
      _Detail('Contains', Text(count == 1 ? '1 item' : '$count items')),
      _Detail('Location', _Location(folder.parentId)),
      _Detail('Created', Text(formatDateTime(folder.createdAt))),
    ],
  );
}

class _Detail extends StatelessWidget {
  const _Detail(this.label, this.value);

  final String label;
  final Widget value;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    // Read out as one line, such as "Size 10 KB"
    return MergeSemantics(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 2,
          children: [
            Text(label, style: theme.textTheme.bodySmall),
            DefaultTextStyle.merge(
              style: theme.textTheme.titleMedium,
              child: value,
            ),
          ],
        ),
      ),
    );
  }
}

// Where the item is, such as "My Drive > Study > University"
class _Location extends ConsumerWidget {
  const _Location(this.folderId);

  // Null in My Drive
  final String? folderId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final id = folderId;
    if (id == null) return const Text('My Drive');

    return Text(
      ref
          .watch(folderPathProvider(id))
          .when(
            loading: () => '…',
            error: (_, _) => "Couldn't load",
            data: (path) => [
              'My Drive',
              for (final part in path.parents) part.name,
              path.name,
            ].join(' > '),
          ),
    );
  }
}
