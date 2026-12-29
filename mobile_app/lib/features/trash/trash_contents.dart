import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../auth/current_user.dart';
import '../drive/drive_file.dart';
import '../drive/drive_folder.dart';

typedef Trash = ({List<DriveFolder> folders, List<DriveFile> files});

Future<Trash> fetchTrash(Dio api) async {
  try {
    final response = await api.get<Map<String, dynamic>>('/trash');
    List<T> read<T>(String key, T Function(Map<String, dynamic>) fromJson) => [
      for (final item in response.data![key] as List)
        fromJson(item as Map<String, dynamic>),
    ];
    return (
      folders: read('folders', DriveFolder.fromJson),
      files: read('files', DriveFile.fromJson),
    );
  } on DioException catch (error) {
    throw ApiError.from(error);
  }
}

final trashProvider = FutureProvider.autoDispose<Trash>((ref) {
  ref.watch(currentUserProvider.select((user) => user.value?.id));
  return fetchTrash(ref.watch(apiClientProvider));
}, retry: (_, _) => null);
