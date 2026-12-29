import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/overlays.dart';
import 'drive_file.dart';
import 'preview_link.dart';

const _channel = MethodChannel('cloudshare/downloads');

// Hands the file to Android, which saves it in Downloads and shows progress
final startDownloadProvider = Provider<Future<void> Function(DriveFile)>((ref) {
  final api = ref.watch(apiClientProvider);
  return (file) async {
    // A fresh address, as an older one may have run out
    final link = await fetchPreviewLink(api, file.id);
    await _channel.invokeMethod<void>('download', {
      'url': link.downloadUrl,
      'name': file.name,
      'type': file.mimeType,
    });
  };
});

// Starts a download and says what happened
Future<void> downloadFile(BuildContext context, DriveFile file) async {
  final start = ProviderScope.containerOf(context).read(startDownloadProvider);
  var message = 'Downloading ${file.name}';
  try {
    await start(file);
  } on ApiError catch (error) {
    message = error.message;
  } on PlatformException catch (error) {
    message = error.code == 'permission'
        ? 'Allow storage access, then download again'
        : "Couldn't start the download";
  }
  if (context.mounted) showMessage(context, message);
}
