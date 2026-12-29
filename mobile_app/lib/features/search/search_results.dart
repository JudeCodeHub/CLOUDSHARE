import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../auth/current_user.dart';
import '../drive/drive_file.dart';
import '../drive/drive_folder.dart';

typedef SearchResults = ({
  List<DriveFolder> folders,
  List<DriveFile> files,
  // Every folder's name by its id, to say where a file is
  Map<String, String> folderNames,
});

Future<SearchResults> fetchSearch(Dio api, String text) async {
  Future<List<T>> list<T>(
    String key,
    Map<String, Object> query,
    T Function(Map<String, dynamic>) fromJson,
  ) async {
    final response = await api.get<Map<String, dynamic>>(
      '/$key',
      queryParameters: query,
    );
    return [
      for (final item in response.data![key] as List)
        fromJson(item as Map<String, dynamic>),
    ];
  }

  // Without a folder, the server looks everywhere
  final folders = list('folders', {'search': text}, DriveFolder.fromJson);
  final files = list('files', {
    'search': text,
    'limit': 100,
  }, DriveFile.fromJson);
  final all = list('folders', {}, DriveFolder.fromJson);
  try {
    await Future.wait([folders, files, all]);
  } on DioException catch (error) {
    throw ApiError.from(error);
  }
  return (
    folders: await folders,
    files: await files,
    folderNames: {for (final folder in await all) folder.id: folder.name},
  );
}

final searchProvider = FutureProvider.autoDispose.family<SearchResults, String>(
  (ref, text) {
    ref.watch(currentUserProvider.select((user) => user.value?.id));
    return fetchSearch(ref.watch(apiClientProvider), text);
  },
  retry: (_, _) => null,
);
