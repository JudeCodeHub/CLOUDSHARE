import 'package:material_ui/material_ui.dart';

import 'drive_file.dart';
import 'file_kind.dart';
import 'thumbnails.dart';

// One file in the grid: its picture or type icon, with the name under it
class FileTile extends StatelessWidget {
  const FileTile({super.key, required this.file, this.onTap});

  final DriveFile file;
  final VoidCallback? onTap;

  static const _pictureHeight = 96.0;

  // The tile's height, which grows with the phone's text size
  static double heightFor(BuildContext context) =>
      MediaQuery.textScalerOf(context).scale(20) + _pictureHeight + 22;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final kind = FileKind.of(file.mimeType);

    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SizedBox(
              height: _pictureHeight,
              child: ColoredBox(
                color: theme.colorScheme.surfaceContainerHighest,
                child: Thumbnail(
                  file: file,
                  fallback: Center(
                    child: Icon(kind.icon, size: 34, color: kind.color),
                  ),
                ),
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 11),
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: Text(
                    file.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.titleMedium?.copyWith(fontSize: 13),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
