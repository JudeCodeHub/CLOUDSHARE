import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../auth/current_user.dart';

typedef KindUsage = ({String kind, int size, int fileCount});

// Space used per kind of file, and how much of it is in the trash
typedef StorageDetails = ({List<KindUsage> kinds, int trashedSize});

final storageProvider = FutureProvider.autoDispose<StorageDetails>((ref) async {
  ref.watch(currentUserProvider.select((user) => user.value?.id));
  try {
    final response = await ref
        .watch(apiClientProvider)
        .get<Map<String, dynamic>>('/auth/storage');
    return (
      kinds: [
        for (final row in response.data!['kinds'] as List)
          (
            kind: (row as Map<String, dynamic>)['kind'] as String,
            size: row['size'] as int,
            fileCount: row['file_count'] as int,
          ),
      ],
      trashedSize: response.data!['trashed_size'] as int,
    );
  } on DioException catch (error) {
    throw ApiError.from(error);
  }
}, retry: (_, _) => null);
