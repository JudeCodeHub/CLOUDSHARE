import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../core/cookie_store.dart';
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

// The server makes the ZIP while Android downloads it, so it needs the login
final startZipProvider =
    Provider<Future<String> Function(Set<String>, Set<String>)>((ref) {
      final api = ref.watch(apiClientProvider);
      final cookies = ref.watch(cookieJarProvider);
      return (fileIds, folderIds) async {
        final items = {
          'folder_ids': [...folderIds],
          'file_ids': [...fileIds],
        };
        // Asked first, for the name and because Android can't show the reason
        final String name;
        try {
          final check = await api.post<Map<String, dynamic>>(
            '/items/zip/check',
            data: items,
          );
          name = check.data!['name'] as String;
        } on DioException catch (error) {
          throw ApiError.from(error);
        }
        final url = Uri.parse('${api.options.baseUrl}/items/zip')
            .replace(queryParameters: {'items': jsonEncode(items)});
        final login = await cookies.loadForRequest(url);
        await _channel.invokeMethod<void>('download', {
          'url': '$url',
          'name': name,
          'type': 'application/zip',
          'cookie': [
            for (final cookie in login) '${cookie.name}=${cookie.value}',
          ].join('; '),
        });
        return name;
      };
    });

// The whole list goes into the address, which can only be so long
const _maxZipItems = 200;

Future<void> downloadFile(BuildContext context, DriveFile file) {
  final start = ProviderScope.containerOf(context).read(startDownloadProvider);
  return _download(context, () async {
    await start(file);
    return file.name;
  });
}

// Folders, or several items, arrive as one ZIP
Future<void> downloadZip(
  BuildContext context, {
  Set<String> fileIds = const {},
  Set<String> folderIds = const {},
}) async {
  if (fileIds.length + folderIds.length > _maxZipItems) {
    return showMessage(context, 'Select up to $_maxZipItems items to download');
  }
  final start = ProviderScope.containerOf(context).read(startZipProvider);
  await _download(context, () => start(fileIds, folderIds));
}

// Starts a download and says what happened
Future<void> _download(
  BuildContext context,
  Future<String> Function() start,
) async {
  // What was tapped can be gone before the server answers
  final screen = Navigator.of(context, rootNavigator: true).context;
  String message;
  try {
    message = 'Downloading ${await start()}';
  } on ApiError catch (error) {
    message = error.message;
  } on PlatformException catch (error) {
    message = error.code == 'permission'
        ? 'Allow storage access, then download again'
        : "Couldn't start the download";
  }
  if (screen.mounted) showMessage(screen, message);
}
