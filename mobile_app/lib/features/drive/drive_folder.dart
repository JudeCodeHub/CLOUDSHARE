// A folder, as the server sends it
class DriveFolder {
  const DriveFolder({
    required this.id,
    required this.name,
    required this.icon,
    required this.color,
    required this.createdAt,
    this.trashedAt,
    this.parentId,
    this.itemCount = 0,
  });

  factory DriveFolder.fromJson(Map<String, dynamic> json) {
    return DriveFolder(
      id: json['id'] as String,
      name: json['name'] as String,
      icon: json['icon'] as String,
      color: json['color'] as String,
      createdAt: DateTime.parse(json['created_at'] as String),
      trashedAt: DateTime.tryParse(json['trashed_at'] as String? ?? ''),
      parentId: json['parent_id'] as String?,
      itemCount: json['item_count'] as int? ?? 0,
    );
  }

  final String id;
  final String name;
  // The names the website uses, such as "Briefcase" and "amber"
  final String icon;
  final String color;
  final DateTime createdAt;
  // Only for what is in Trash
  final DateTime? trashedAt;
  // Null in My Drive
  final String? parentId;
  // The folders and files directly inside
  final int itemCount;
}
