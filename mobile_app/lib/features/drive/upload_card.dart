import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import '../../widgets/overlays.dart';
import 'uploads.dart';

// Floats above the bottom bar while uploading, or after something failed
class UploadCard extends ConsumerWidget {
  const UploadCard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    ref.listen(uploadsProvider, (before, after) {
      _sayWhenDone(context, before ?? [], after);
    });
    final items = ref.watch(uploadsProvider);
    final active = items.where((item) => item.isActive);
    final failed = items.where(
      (item) => item.status == UploadState.failed && !item.isSeen,
    );

    if (active.isNotEmpty) return _progress(context, items, active.first);
    if (failed.isEmpty) return const SizedBox.shrink();

    final theme = Theme.of(context);
    return _card(
      context,
      title: failed.length == 1
          ? '1 upload failed'
          : '${failed.length} uploads failed',
      icon: Icon(
        LucideIcons.circleAlert,
        size: 18,
        color: theme.colorScheme.error,
      ),
    );
  }

  // The batch that is going, and how many of its bytes are sent
  Widget _progress(
    BuildContext context,
    List<UploadItem> items,
    UploadItem current,
  ) {
    final batch = items.where((item) => item.batch == current.batch).toList();
    final finished = batch.where((item) => !item.isActive).length;
    var all = 0;
    var sent = 0.0;
    for (final item in batch) {
      all += item.file.size;
      sent += item.file.size * (item.isActive ? item.fraction : 1);
    }
    final percent = all == 0 ? 0 : (sent * 100 / all).floor();
    final title = batch.length == 1
        ? 'Uploading ${current.file.name}'
        : 'Uploading ${finished + 1} of ${batch.length}';

    return _card(
      context,
      title: title,
      icon: const Icon(LucideIcons.chevronUp, size: 18),
      below: Row(
        spacing: 8,
        children: [
          Expanded(
            child: LinearProgressIndicator(
              value: percent / 100,
              minHeight: 6,
              borderRadius: BorderRadius.circular(3),
              semanticsLabel: title,
            ),
          ),
          Text('$percent%', style: Theme.of(context).textTheme.bodySmall),
        ],
      ),
    );
  }

  // Tapping it opens the list
  Widget _card(
    BuildContext context, {
    required String title,
    required Widget icon,
    Widget? below,
  }) {
    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => context.push(Routes.uploads),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            spacing: 8,
            children: [
              Row(
                spacing: 8,
                children: [
                  Expanded(
                    child: Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleMedium
                          ?.copyWith(fontSize: 13),
                    ),
                  ),
                  icon,
                ],
              ),
              ?below,
            ],
          ),
        ),
      ),
    );
  }

  // Failures stay on the card, so only a full success gets a message
  void _sayWhenDone(
    BuildContext context,
    List<UploadItem> before,
    List<UploadItem> after,
  ) {
    final wasBusy = before.any((item) => item.isActive);
    if (!wasBusy || after.isEmpty || after.any((item) => item.isActive)) return;

    final batch = after.where((item) => item.batch == after.last.batch);
    if (batch.any((item) => item.status == UploadState.failed)) return;
    final what = batch.length == 1
        ? batch.single.file.name
        : '${batch.length} files';
    showMessage(context, 'Uploaded $what');
  }
}
