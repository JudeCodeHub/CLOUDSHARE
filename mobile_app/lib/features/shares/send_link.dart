import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

const _channel = MethodChannel('cloudshare/downloads');

// Opens Android's list of apps to send the text with
final sendTextProvider = Provider<Future<void> Function(String)>(
  (ref) =>
      (text) => _channel.invokeMethod<void>('send', {'text': text}),
);
