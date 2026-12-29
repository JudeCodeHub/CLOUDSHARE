import 'package:material_ui/material_ui.dart';

import 'folder_icons.dart';

// The same colours as the website; the names are what the server saves
const _colors = {
  'violet': Color(0xFF8B5CF6),
  'indigo': Color(0xFF6366F1),
  'blue': Color(0xFF3B82F6),
  'sky': Color(0xFF0EA5E9),
  'teal': Color(0xFF14B8A6),
  'emerald': Color(0xFF10B981),
  'green': Color(0xFF16A34A),
  'amber': Color(0xFFF59E0B),
  'orange': Color(0xFFF97316),
  'red': Color(0xFFEF4444),
  'rose': Color(0xFFF43F5E),
  'pink': Color(0xFFEC4899),
  'fuchsia': Color(0xFFD946EF),
  'stone': Color(0xFF78716C),
};

final folderColorNames = _colors.keys.toList();

Color folderColor(String name) => _colors[name] ?? _colors['green']!;

IconData folderIcon(String name) => folderIcons[name] ?? folderIcons['Folder']!;
