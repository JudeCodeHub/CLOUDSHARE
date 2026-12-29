import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../auth/current_user.dart';

// One step of the path to a folder
typedef PathPart = ({String id, String name});

// A folder's own name, and the folders above it from the top down
typedef FolderPath = ({String name, List<PathPart> parents});

Future<FolderPath> fetchFolderPath(Dio api, String folderId) async {
  PathPart read(Object? json) {
    final map = json! as Map<String, dynamic>;
    return (id: map['id'] as String, name: map['name'] as String);
  }

  try {
    final response = await api.get<Map<String, dynamic>>('/folders/$folderId');
    final data = response.data!;
    return (
      name: read(data['folder']).name,
      parents: [for (final part in data['breadcrumbs'] as List) read(part)],
    );
  } on DioException catch (error) {
    throw ApiError.from(error);
  }
}

final folderPathProvider = FutureProvider.autoDispose
    .family<FolderPath, String>((ref, folderId) {
      ref.watch(currentUserProvider.select((user) => user.value?.id));
      return fetchFolderPath(ref.watch(apiClientProvider), folderId);
    }, retry: (_, _) => null);
