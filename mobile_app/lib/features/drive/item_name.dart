// The same rules as the server, for files and folders
String? checkItemName(String? value) {
  final name = value?.trim() ?? '';
  if (name.isEmpty) return 'Name is required';
  if (name.length > 255) return 'Name is too long';
  return null;
}
