import 'folder_icons.dart';

// Shown first, because they fit many folders; the same as the website
const _popular = [
  'Folder', 'Briefcase', 'GraduationCap', 'BookOpen', 'Image', 'Camera', //
  'Music', 'Video', 'FileText', 'Receipt', 'Wallet', 'CreditCard',
  'ChartPie', 'Calendar', 'User', 'Users', 'Heart', 'Star',
  'House', 'Building', 'Car', 'Plane', 'MapPin', 'Globe',
  'ShoppingCart', 'Package', 'Gift', 'Gamepad2', 'Dumbbell', 'Stethoscope',
  'Utensils', 'Coffee', 'Code', 'Database', 'Laptop', 'Smartphone',
  'Palette', 'Megaphone', 'Mail', 'Lock', 'Shield', 'Key',
  'Archive', 'Cloud', 'Rocket', 'Lightbulb', 'Trophy', 'Bookmark',
  'Tag', 'Flag', 'Leaf', 'PawPrint', 'Baby', 'Layers',
];

// "ShoppingCart" is "shopping cart"
String iconLabel(String name) => name
    .replaceAllMapped(
      RegExp('([a-z])([A-Z0-9])|([A-Z])(?=[A-Z][a-z])'),
      (match) => '${match[1] ?? ''}${match[3] ?? ''} ${match[2] ?? ''}',
    )
    .toLowerCase();

final _labels = {
  for (final name in [
    ..._popular.where(folderIcons.containsKey),
    ...folderIcons.keys.where((name) => !_popular.contains(name)),
  ])
    name: iconLabel(name),
};

// The names whose label has every word that was typed
List<String> searchIcons(String search) {
  final words = search.toLowerCase().split(' ');
  return [
    for (final entry in _labels.entries)
      if (words.every(entry.value.contains)) entry.key,
  ];
}
