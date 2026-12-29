import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/overlays.dart';
import 'drive_contents.dart';
import 'folder_path.dart';

// Moves files and folders to Trash at once, and offers to bring them back
Future<void> trashItems(
  BuildContext context, {
  Set<String> fileIds = const {},
  Set<String> folderIds = const {},
}) async {
  // The row that was tapped is gone once the list reloads
  final container = ProviderScope.containerOf(context);
  final screen = Navigator.of(context, rootNavigator: true).context;
  final items = {
    'folder_ids': [...folderIds],
    'file_ids': [...fileIds],
  };

  // The server's message if it failed
  Future<String?> send(String path) async {
    try {
      await container.read(apiClientProvider).post<void>(path, data: items);
    } on DioException catch (error) {
      return ApiError.from(error).message;
    }
    container.invalidate(driveProvider);
    container.invalidate(folderPathProvider);
    return null;
  }

  Future<void> restore() async {
    final problem = await send('/items/restore');
    if (screen.mounted) showMessage(screen, problem ?? 'Restored');
  }

  final problem = await send('/items/trash');
  if (!screen.mounted) return;
  if (problem != null) return showMessage(screen, problem);
  showMessage(screen, 'Moved to Trash', actionLabel: 'Undo', onAction: restore);
}
