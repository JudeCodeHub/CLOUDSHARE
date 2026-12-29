// A stored file, as the server sends it
class DriveFile {
  const DriveFile({
    required this.id,
    required this.name,
    required this.mimeType,
    required this.size,
    required this.createdAt,
    this.trashedAt,
    this.folderId,
    this.thumbnailUrl,
    this.isThumbnailPending = false,
  });

  factory DriveFile.fromJson(Map<String, dynamic> json) {
    return DriveFile(
      id: json['id'] as String,
      name: json['name'] as String,
      mimeType: json['mime_type'] as String,
      size: json['size'] as int,
      createdAt: DateTime.parse(json['created_at'] as String),
      trashedAt: DateTime.tryParse(json['trashed_at'] as String? ?? ''),
      folderId: json['folder_id'] as String?,
      thumbnailUrl: json['thumbnail_url'] as String?,
      isThumbnailPending: json['is_thumbnail_pending'] as bool? ?? false,
    );
  }

  final String id;
  final String name;
  final String mimeType;
  // In bytes
  final int size;
  final DateTime createdAt;
  // Only for what is in Trash
  final DateTime? trashedAt;
  // Null in My Drive
  final String? folderId;
  // A short-lived address; only pictures and videos have one
  final String? thumbnailUrl;
  final bool isThumbnailPending;
}
