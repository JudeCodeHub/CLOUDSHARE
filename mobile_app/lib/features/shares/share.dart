// A share link, as the server sends it
class Share {
  const Share({
    required this.id,
    required this.token,
    required this.permission,
    required this.isFolder,
    required this.resourceId,
    required this.name,
    this.mimeType,
    this.icon,
    this.color,
    this.expiresAt,
    this.maxDownloads,
    this.hasPassword = false,
    this.views = 0,
    this.downloads = 0,
  });

  factory Share.fromJson(Map<String, dynamic> json) {
    final resource = json['resource'] as Map<String, dynamic>;
    return Share(
      id: json['id'] as String,
      token: json['token'] as String,
      permission: json['permission'] as String,
      isFolder: json['resource_type'] == 'folder',
      resourceId: json['resource_id'] as String,
      name: resource['name'] as String,
      mimeType: resource['mime_type'] as String?,
      icon: resource['icon'] as String?,
      color: resource['color'] as String?,
      expiresAt: DateTime.tryParse(json['expires_at'] as String? ?? ''),
      maxDownloads: json['max_downloads'] as int?,
      hasPassword: json['has_password'] as bool? ?? false,
      views: json['access_count'] as int? ?? 0,
      downloads: json['download_count'] as int? ?? 0,
    );
  }

  final String id;
  // The secret part of the link
  final String token;
  // "view" or "download"
  final String permission;
  final bool isFolder;
  final String resourceId;
  final String name;
  // Only for files
  final String? mimeType;
  // Only for folders
  final String? icon;
  final String? color;
  // Null when it never ends
  final DateTime? expiresAt;
  final int? maxDownloads;
  final bool hasPassword;
  final int views;
  final int downloads;

  bool get canDownload => permission == 'download';
}
