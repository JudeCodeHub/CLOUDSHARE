import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/overlays.dart';
import 'drive_contents.dart';
import 'folder_path.dart';
import 'folder_picker.dart';

// Asks where to, then moves one file or folder there
Future<void> moveItem(
  BuildContext context, {
  required String name,
  required String? from,
  String? fileId,
  String? folderId,
}) async {
  // The row that was tapped can be gone before the server answers
  final container = ProviderScope.containerOf(context);
  final screen = Navigator.of(context, rootNavigator: true).context;
  final target = await pickFolder(
    context,
    title: 'Move $name',
    from: from,
    // A folder can't go inside itself
    hidden: {?folderId},
  );
  if (target == null) return;

  var message = 'Moved';
  try {
    await container
        .read(apiClientProvider)
        .post<void>(
          '/items/move',
          data: {
            'items': {
              'folder_ids': [?folderId],
              'file_ids': [?fileId],
            },
            'target_folder': target.id,
          },
        );
    container.invalidate(driveProvider);
    container.invalidate(folderPathProvider);
  } on DioException catch (error) {
    message = ApiError.from(error).message;
  }
  if (screen.mounted) showMessage(screen, message);
}
