import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mime/mime.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import 'picked_file.dart';

// Sends one file to the server, into My Drive or the folder folderId
Future<void> uploadFile(
  Dio api,
  PickedFile file, {
  String? folderId,
  // Called with how much has been sent, from 0 to 1
  void Function(double fraction)? onProgress,
  CancelToken? cancel,
}) async {
  try {
    final form = FormData.fromMap({
      'folder_id': ?folderId,
      'files': await MultipartFile.fromFile(
        file.path,
        filename: file.name,
        // The server saves this as the file's type
        contentType: DioMediaType.parse(
          lookupMimeType(file.name) ?? 'application/octet-stream',
        ),
      ),
    });
    await api.post<void>(
      '/files/upload',
      data: form,
      cancelToken: cancel,
      onSendProgress: (sent, total) {
        if (total > 0) onProgress?.call(sent / total);
      },
      options: Options(
        // A big file can take longer than the usual limits
        sendTimeout: Duration.zero,
        receiveTimeout: const Duration(minutes: 5),
      ),
    );
  } on DioException catch (error) {
    throw ApiError.from(error);
  }
}

typedef Upload = Future<void> Function(
  PickedFile file, {
  String? folderId,
  void Function(double fraction)? onProgress,
  CancelToken? cancel,
});

final uploadFileProvider = Provider<Upload>((ref) {
  final api = ref.watch(apiClientProvider);
  return (file, {folderId, onProgress, cancel}) => uploadFile(
    api,
    file,
    folderId: folderId,
    onProgress: onProgress,
    cancel: cancel,
  );
});
