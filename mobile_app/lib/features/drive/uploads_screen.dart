import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:mime/mime.dart';

import '../../core/format.dart';
import '../../widgets/state_views.dart';
import 'file_kind.dart';
import 'uploads.dart';

// What is uploading, what finished and what failed
class UploadsScreen extends ConsumerWidget {
  const UploadsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final items = ref.watch(uploadsProvider);
    final active = items.where((item) => item.isActive);
    final done = items.where((item) => item.status == UploadState.done);
    final failed = items.where((item) => item.status == UploadState.failed);

    // Looking at the failures takes them off the card
    if (failed.any((item) => !item.isSeen)) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (context.mounted) ref.read(uploadsProvider.notifier).markSeen();
      });
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Uploads')),
      body: items.isEmpty
          ? const EmptyView(
              icon: LucideIcons.cloudUpload,
              title: 'No uploads',
              message: 'Files you add will show here.',
            )
          : ListView(
              children: [
                ..._section(context, 'In progress', active),
                ..._section(context, 'Done', done),
                ..._section(context, 'Failed', failed),
              ],
            ),
    );
  }

  List<Widget> _section(
    BuildContext context,
    String heading,
    Iterable<UploadItem> items,
  ) {
    if (items.isEmpty) return [];

    return [
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
        child: Semantics(
          header: true,
          child: Text(
            heading,
            style: Theme.of(context).textTheme.bodySmall
                ?.copyWith(fontSize: 13, fontWeight: FontWeight.w700),
          ),
        ),
      ),
      for (final item in items) _UploadRow(item),
    ];
  }
}

class _UploadRow extends ConsumerWidget {
  const _UploadRow(this.item);

  final UploadItem item;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);

    return ListTile(
      shape: Border(
        bottom: BorderSide(color: theme.colorScheme.outlineVariant),
      ),
      leading: KindTile(FileKind.of(lookupMimeType(item.file.name) ?? '')),
      title: Text(
        item.file.name,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: theme.textTheme.titleMedium,
      ),
      subtitle: _detail(theme),
      trailing: _action(ref),
    );
  }

  // Cancel while it can, a tick when done, Retry after a failure
  Widget _action(WidgetRef ref) {
    final uploads = ref.read(uploadsProvider.notifier);

    return switch (item.status) {
      UploadState.waiting || UploadState.uploading => IconButton(
        tooltip: 'Cancel upload',
        icon: const Icon(LucideIcons.x, size: 20),
        onPressed: () => uploads.cancel(item.id),
      ),
      UploadState.done => const Icon(
        LucideIcons.circleCheck,
        color: Color(0xFF22C55E),
        semanticLabel: 'Uploaded',
      ),
      UploadState.failed => TextButton(
        onPressed: () => uploads.retry(item.id),
        child: const Text('Retry'),
      ),
    };
  }

  Widget _detail(ThemeData theme) {
    final style = theme.textTheme.bodySmall;
    final size = item.file.size;

    return switch (item.status) {
      UploadState.waiting => Text('Waiting', style: style),
      UploadState.done => Text(formatSize(size), style: style),
      UploadState.failed => Text(
        item.problem ?? 'Upload failed',
        style: style?.copyWith(color: theme.colorScheme.error),
      ),
      UploadState.uploading => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 4,
        children: [
          const SizedBox(height: 2),
          LinearProgressIndicator(
            value: item.fraction,
            minHeight: 6,
            borderRadius: BorderRadius.circular(3),
            semanticsLabel: 'Uploading ${item.file.name}',
          ),
          Text(
            '${formatSize((size * item.fraction).round())} of '
            '${formatSize(size)}',
            style: style,
          ),
        ],
      ),
    };
  }
}
