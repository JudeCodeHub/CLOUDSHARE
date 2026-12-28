import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../auth/current_user.dart';
import 'drive_file.dart';
import 'drive_folder.dart';

// What is directly inside one folder
class DriveContents {
  const DriveContents({required this.folders, required this.files});

  final List<DriveFolder> folders;
  final List<DriveFile> files;

  bool get isEmpty => folders.isEmpty && files.isEmpty;
}

// A null folderId means My Drive
Future<DriveContents> fetchDrive(Dio api, String? folderId) async {
  // The word "null" asks for My Drive; leaving it out would list everything
  final id = folderId ?? 'null';

  Future<List<T>> list<T>(
    String key,
    String parentKey,
    T Function(Map<String, dynamic>) fromJson,
  ) async {
    final response = await api.get<Map<String, dynamic>>(
      '/$key',
      queryParameters: {parentKey: id},
    );
    final items = response.data![key] as List;
    return [for (final item in items) fromJson(item as Map<String, dynamic>)];
  }

  // Both are asked for at the same time
  final folders = list('folders', 'parent_id', DriveFolder.fromJson);
  final files = list('files', 'folder_id', DriveFile.fromJson);
  try {
    await Future.wait([folders, files]);
  } on DioException catch (error) {
    throw ApiError.from(error);
  }
  return DriveContents(folders: await folders, files: await files);
}

final driveProvider = FutureProvider.autoDispose.family<DriveContents, String?>(
  (ref, folderId) {
    // Starts over for another account, so nobody sees the last person's files
    ref.watch(currentUserProvider.select((user) => user.value?.id));
    return fetchDrive(ref.watch(apiClientProvider), folderId);
  },
  // Show the problem at once instead of trying again in the background
  retry: (_, _) => null,
);
