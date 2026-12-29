import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../auth/current_user.dart';

// Short-lived addresses of a file in storage: to show it and to save it
typedef PreviewLink = ({String previewUrl, String downloadUrl});

Future<PreviewLink> fetchPreviewLink(Dio api, String fileId) async {
  try {
    final response = await api.get<Map<String, dynamic>>(
      '/files/$fileId/preview',
    );
    final data = response.data!;
    return (
      previewUrl: data['preview_url'] as String,
      downloadUrl: data['download_url'] as String,
    );
  } on DioException catch (error) {
    throw ApiError.from(error);
  }
}

// Asked again each time a preview opens, as the addresses run out
final previewLinkProvider = FutureProvider.autoDispose
    .family<PreviewLink, String>((ref, fileId) {
      ref.watch(currentUserProvider.select((user) => user.value?.id));
      return fetchPreviewLink(ref.watch(apiClientProvider), fileId);
    }, retry: (_, _) => null);
