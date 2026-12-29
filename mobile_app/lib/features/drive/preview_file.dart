import 'package:flutter_cache_manager/flutter_cache_manager.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

// Gets a file onto the phone and answers with where it is
typedef PreviewDownload = Future<String> Function(String fileId, String url);

// Kept in the same cache as the pictures, so logging out removes it
final previewDownloadProvider = Provider<PreviewDownload>((ref) {
  return (fileId, url) async {
    final file = await DefaultCacheManager().getSingleFile(
      url,
      key: 'preview-$fileId',
    );
    return file.path;
  };
});
