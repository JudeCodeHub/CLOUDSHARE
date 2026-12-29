import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/overlays.dart';
import '../auth/current_user.dart';
import '../drive/refresh_items.dart';

// Sends one change to Trash, reloads the lists and says what happened
Future<void> _send(
  BuildContext context,
  Future<void> Function(Dio api) request,
  String done,
) async {
  // The row that was tapped is gone once the list reloads
  final container = ProviderScope.containerOf(context);
  final screen = Navigator.of(context, rootNavigator: true).context;
  var message = done;
  try {
    await request(container.read(apiClientProvider));
    refreshItems(container.invalidate);
    // Deleting forever frees storage
    await container.read(currentUserProvider.notifier).refresh();
  } on DioException catch (error) {
    message = ApiError.from(error).message;
  }
  if (screen.mounted) showMessage(screen, message);
}

Map<String, Object> _selection(String? fileId, String? folderId) => {
  'folder_ids': [?folderId],
  'file_ids': [?fileId],
};

Future<void> restoreItem(
  BuildContext context, {
  String? fileId,
  String? folderId,
}) {
  return _send(
    context,
    (api) =>
        api.post<void>('/items/restore', data: _selection(fileId, folderId)),
    'Restored',
  );
}

// Asks first, because this can't be undone
Future<void> deleteForever(
  BuildContext context, {
  required String name,
  String? fileId,
  String? folderId,
}) async {
  final isSure = await confirmAction(
    context,
    title: 'Delete forever?',
    message: '"$name" will be deleted forever. You can\'t undo this.',
    actionLabel: 'Delete',
    isDangerous: true,
  );
  if (!isSure || !context.mounted) return;
  await _send(
    context,
    (api) =>
        api.post<void>('/items/delete', data: _selection(fileId, folderId)),
    'Deleted forever',
  );
}

Future<void> emptyTrash(BuildContext context, int count) async {
  final items = count == 1 ? '1 item' : '$count items';
  final isSure = await confirmAction(
    context,
    title: 'Empty Trash?',
    message: "$items will be deleted forever. You can't undo this.",
    actionLabel: 'Delete',
    isDangerous: true,
  );
  if (!isSure || !context.mounted) return;
  await _send(
    context,
    (api) => api.delete<void>('/trash/empty'),
    'Trash emptied',
  );
}
