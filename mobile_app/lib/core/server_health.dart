import 'dart:convert';
import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'config.dart';

// True when the server and its database answer
Future<bool> checkServer() async {
  final client = HttpClient()..connectionTimeout = const Duration(seconds: 5);
  try {
    final request = await client.getUrl(
      Uri.parse('${AppConfig.apiUrl}/api/health'),
    );
    final response = await request.close().timeout(const Duration(seconds: 5));
    await response.transform(utf8.decoder).drain<void>();
    return response.statusCode == HttpStatus.ok;
  } on Exception {
    return false;
  } finally {
    client.close(force: true);
  }
}

final serverHealthProvider = FutureProvider.autoDispose<bool>(
  (ref) => checkServer(),
);
