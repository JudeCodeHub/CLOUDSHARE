import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import 'uploads.dart';

// Floats above the bottom bar while files are uploading
class UploadCard extends ConsumerWidget {
  const UploadCard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final upload = ref.watch(uploadsProvider);
    if (upload == null) return const SizedBox.shrink();

    final theme = Theme.of(context);
    final title = upload.total == 1
        ? 'Uploading ${upload.name}'
        : 'Uploading ${upload.number} of ${upload.total}';

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(12),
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
                    style: theme.textTheme.titleMedium?.copyWith(fontSize: 13),
                  ),
                ),
                Text('${upload.percent}%', style: theme.textTheme.bodySmall),
              ],
            ),
            LinearProgressIndicator(
              value: upload.percent / 100,
              minHeight: 6,
              borderRadius: BorderRadius.circular(3),
              semanticsLabel: title,
            ),
          ],
        ),
      ),
    );
  }
}
