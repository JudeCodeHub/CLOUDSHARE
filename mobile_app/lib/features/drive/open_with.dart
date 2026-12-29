import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:path_provider/path_provider.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/overlays.dart';
import 'drive_file.dart';
import 'preview_file.dart';
import 'preview_link.dart';

const _channel = MethodChannel('cloudshare/downloads');

// The one folder that other apps are allowed to read from
Future<Directory> _openFolder() async =>
    Directory('${(await getTemporaryDirectory()).path}/open');

// Removes the last opened file
Future<void> clearOpenedFiles() async {
  final folder = await _openFolder();
  if (folder.existsSync()) await folder.delete(recursive: true);
}

// The other app sees the file's real name, not the one used in the cache
Future<String> copyForOpening(
  String source,
  String name,
  Directory folder,
) async {
  await folder.create(recursive: true);
  // Only the last part, so a name can't point outside the folder
  final safeName = name.split('/').last;
  final copy = await File(source).copy('${folder.path}/$safeName');
  return copy.path;
}

// Fetches the file and shows Android's list of apps that can open it
final openWithProvider = Provider<Future<void> Function(DriveFile)>((ref) {
  final api = ref.watch(apiClientProvider);
  final download = ref.watch(previewDownloadProvider);
  return (file) async {
    final link = await fetchPreviewLink(api, file.id);
    final cached = await download(file.id, link.previewUrl);
    await clearOpenedFiles();
    final path = await copyForOpening(cached, file.name, await _openFolder());
    await _channel.invokeMethod<void>('open', {
      'path': path,
      'type': file.mimeType,
    });
  };
});

Future<void> openWith(BuildContext context, DriveFile file) async {
  final open = ProviderScope.containerOf(context).read(openWithProvider);
  showMessage(context, 'Opening ${file.name}…');
  String? problem;
  try {
    await open(file);
  } on ApiError catch (error) {
    problem = error.message;
  } on Exception {
    problem = "Couldn't open this file";
  }
  if (!context.mounted) return;
  if (problem == null) {
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
  } else {
    showMessage(context, problem);
  }
}
