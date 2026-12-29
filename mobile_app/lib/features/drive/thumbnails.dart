import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter_cache_manager/flutter_cache_manager.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import 'drive_file.dart';

typedef ThumbnailImage = ImageProvider Function(DriveFile file);

// Downloads a thumbnail once, then reads it from the phone
final thumbnailImageProvider = Provider<ThumbnailImage>((ref) {
  return (file) => CachedNetworkImageProvider(
    file.thumbnailUrl!,
    // The address changes on every load, but the picture stays the same
    cacheKey: file.id,
  );
});

// Run at log out, so no pictures stay behind on the phone
final clearThumbnailsProvider = Provider<Future<void> Function()>(
  (ref) => DefaultCacheManager().emptyCache,
);
