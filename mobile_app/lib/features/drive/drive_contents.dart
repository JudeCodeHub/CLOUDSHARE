import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../auth/current_user.dart';
import 'drive_file.dart';
import 'drive_folder.dart';
import 'sort_order.dart';

// Files arrive this many at a time; folders all at once
const pageSize = 50;

// What is directly inside one folder
class DriveContents {
  const DriveContents({
    required this.folders,
    required this.files,
    this.hasMore = false,
    this.isLoadingMore = false,
    this.problem,
  });

  final List<DriveFolder> folders;
  final List<DriveFile> files;
  // Whether the server may have more files
  final bool hasMore;
  final bool isLoadingMore;
  // Why the last request for more failed
  final ApiError? problem;

  bool get isEmpty => folders.isEmpty && files.isEmpty;
}

Future<List<T>> _fetchList<T>(
  Dio api,
  String key,
  Map<String, Object> query,
  T Function(Map<String, dynamic>) fromJson,
) async {
  final response = await api.get<Map<String, dynamic>>(
    '/$key',
    queryParameters: query,
  );
  final items = response.data![key] as List;
  return [for (final item in items) fromJson(item as Map<String, dynamic>)];
}

// The word "null" asks for My Drive; leaving it out would list everything
Future<List<DriveFile>> _fetchFiles(
  Dio api,
  String? folderId,
  SortOrder sort,
  int offset,
) {
  return _fetchList(api, 'files', {
    'folder_id': folderId ?? 'null',
    'sort': sort.query,
    'limit': pageSize,
    'offset': offset,
  }, DriveFile.fromJson);
}

// A null folderId means My Drive
Future<DriveContents> fetchDrive(
  Dio api,
  String? folderId,
  SortOrder sort,
) async {
  // Both are asked for at the same time
  final folders = _fetchList(api, 'folders', {
    'parent_id': folderId ?? 'null',
    // Folders have no size, so the server sorts those by name
    'sort': sort.query,
  }, DriveFolder.fromJson);
  final files = _fetchFiles(api, folderId, sort, 0);
  try {
    await Future.wait([folders, files]);
  } on DioException catch (error) {
    throw ApiError.from(error);
  }
  return DriveContents(
    folders: await folders,
    files: await files,
    hasMore: (await files).length == pageSize,
  );
}

class DriveNotifier extends AsyncNotifier<DriveContents> {
  DriveNotifier(this.folderId);

  final String? folderId;

  @override
  Future<DriveContents> build() {
    // Starts over for another account, so nobody sees the last person's files
    ref.watch(currentUserProvider.select((user) => user.value?.id));
    return fetchDrive(
      ref.watch(apiClientProvider),
      folderId,
      ref.watch(sortChoiceProvider),
    );
  }

  Future<void> loadMore() async {
    final shown = state.value;
    if (shown == null || !shown.hasMore || shown.isLoadingMore) return;
    final loading = DriveContents(
      folders: shown.folders,
      files: shown.files,
      hasMore: true,
      isLoadingMore: true,
    );
    state = AsyncData(loading);

    DriveContents next;
    try {
      final more = await _fetchFiles(
        ref.read(apiClientProvider),
        folderId,
        ref.read(sortChoiceProvider),
        shown.files.length,
      );
      // An upload elsewhere shifts the pages, which can repeat a file
      final known = {for (final file in shown.files) file.id};
      next = DriveContents(
        folders: shown.folders,
        files: [...shown.files, ...more.where((f) => !known.contains(f.id))],
        hasMore: more.length == pageSize,
      );
    } on DioException catch (error) {
      next = DriveContents(
        folders: shown.folders,
        files: shown.files,
        hasMore: true,
        problem: ApiError.from(error),
      );
    }
    // Dropped if the list was reloaded or closed in the meantime
    if (ref.mounted && identical(state.value, loading)) state = AsyncData(next);
  }
}

final driveProvider = AsyncNotifierProvider.autoDispose
    .family<DriveNotifier, DriveContents, String?>(
      DriveNotifier.new,
      // Show the problem at once instead of trying again in the background
      retry: (_, _) => null,
    );
