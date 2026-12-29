import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

// The icon and colour that stand for a type of file
enum FileKind {
  image(LucideIcons.image, Color(0xFF8B5CF6)),
  video(LucideIcons.video, Color(0xFFEC4899)),
  audio(LucideIcons.music, Color(0xFFF59E0B)),
  pdf(LucideIcons.fileText, Color(0xFFEF4444)),
  archive(LucideIcons.archive, Color(0xFF78716C)),
  sheet(LucideIcons.fileSpreadsheet, Color(0xFF10B981)),
  document(LucideIcons.fileText, Color(0xFF3B82F6)),
  code(LucideIcons.fileCode, Color(0xFF06B6D4)),
  other(LucideIcons.file, Color(0xFF22C55E));

  const FileKind(this.icon, this.color);

  final IconData icon;
  final Color color;

  factory FileKind.of(String mimeType) {
    bool has(String pattern) => RegExp(pattern).hasMatch(mimeType);

    if (has('^image/')) return image;
    if (has('^video/')) return video;
    if (has('^audio/')) return audio;
    if (mimeType == 'application/pdf') return pdf;
    if (has('zip|tar|rar|compressed')) return archive;
    // Office types also contain "xml", so these come before code
    if (has('excel|spreadsheet|csv')) return sheet;
    if (has('word|presentation|powerpoint|opendocument|^text/plain')) {
      return document;
    }
    if (has('json|javascript|html|css|xml')) return code;
    return other;
  }
}

// The square that shows a file's kind when there is no picture
class KindTile extends StatelessWidget {
  const KindTile(this.kind, {super.key, this.size = 40});

  final FileKind kind;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: kind.color.withValues(alpha: 0.12),
        border: Border.all(color: kind.color.withValues(alpha: 0.25)),
        borderRadius: BorderRadius.circular(size / 4),
      ),
      child: Icon(kind.icon, size: size / 2, color: kind.color),
    );
  }
}
