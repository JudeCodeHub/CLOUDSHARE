import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/features/drive/upload.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

class _FakeServer implements HttpClientAdapter {
  String path = '';
  String body = '';

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    path = options.path;
    body = utf8.decode([await for (final part in requestStream!) ...part]);
    return ResponseBody.fromString('{}', 201);
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  test('sends the file with its name, type and folder', () async {
    final folder = await Directory.systemTemp.createTemp();
    addTearDown(() => folder.delete(recursive: true));
    final file = await File('${folder.path}/x').writeAsString('hello');
    final server = _FakeServer();
    final api = createApiClient(CookieJar())..httpClientAdapter = server;

    final progress = <double>[];
    await uploadFile(
      api,
      (name: 'notes.pdf', path: file.path, size: 5),
      folderId: 'f1',
      onProgress: progress.add,
    );

    expect(progress.last, 1);

    expect(server.path, '/files/upload');
    expect(server.body, contains('name="folder_id"'));
    expect(server.body, contains('name="files"; filename="notes.pdf"'));
    expect(server.body, contains('content-type: application/pdf'));
    expect(server.body, contains('hello'));
  });
}
