import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/overlays.dart';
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
