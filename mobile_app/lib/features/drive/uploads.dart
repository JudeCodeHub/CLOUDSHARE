import 'dart:async';
import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_error.dart';
import '../auth/current_user.dart';
import 'drive_contents.dart';
import 'picked_file.dart';
import 'upload.dart';
import 'upload_limits.dart';

enum UploadState { waiting, uploading, done, failed }

// One file in the queue
class UploadItem {
  const UploadItem({
    required this.id,
    required this.batch,
    required this.file,
    this.folderId,
    this.status = UploadState.waiting,
    this.fraction = 0,
    this.problem,
    this.isSeen = false,
  });

  final int id;
  // Files added while others were still going share a number
  final int batch;
  final PickedFile file;
  final String? folderId;
  final UploadState status;
  // How much has been sent, from 0 to 1
  final double fraction;
  final String? problem;
  // A failure that has been looked at in the list
  final bool isSeen;

  bool get isActive =>
      status == UploadState.waiting || status == UploadState.uploading;

  UploadItem copyWith({
    UploadState? status,
    double? fraction,
    String? problem,
    bool? isSeen,
  }) {
    return UploadItem(
      id: id,
      batch: batch,
      file: file,
      folderId: folderId,
      status: status ?? this.status,
      fraction: fraction ?? this.fraction,
      problem: problem ?? this.problem,
      isSeen: isSeen ?? this.isSeen,
    );
  }
}

// The upload queue; files are sent one at a time, oldest first
class Uploads extends Notifier<List<UploadItem>> {
  int _lastId = 0;
  int _batch = 0;
  bool _isRunning = false;
  // Stops the file that is being sent
  CancelToken? _sending;
  int? _sendingId;

  @override
  List<UploadItem> build() {
    // Another account starts with an empty queue
    ref.watch(currentUserProvider.select((user) => user.value?.id));
    ref.onDispose(() => _sending?.cancel());
    return [];
  }

  void add(List<PickedFile> files, {String? folderId}) {
    final isBusy = state.any((item) => item.isActive);
    if (!isBusy) _batch++;
    state = [
      // A new batch clears away what finished before
      for (final item in state)
        if (isBusy || item.status != UploadState.done) item,
      for (final file in files)
        UploadItem(
          id: ++_lastId,
          batch: _batch,
          file: file,
          folderId: folderId,
        ),
    ];
    if (!_isRunning) unawaited(_run());
  }

  // Takes a file off the queue, stopping it if it is being sent
  void cancel(int id) {
    if (id == _sendingId) _sending?.cancel();
    state = [
      for (final item in state)
        if (item.id != id) item,
    ];
  }

  // Puts a failed file at the end of the queue again
  void retry(int id) {
    final item = state.where((item) => item.id == id).firstOrNull;
    if (item == null || item.status != UploadState.failed) return;
    cancel(id);
    add([item.file], folderId: item.folderId);
  }

  void markSeen() {
    state = [
      for (final item in state)
        item.status == UploadState.failed ? item.copyWith(isSeen: true) : item,
    ];
  }

  void _change(int id, UploadItem Function(UploadItem) change) {
    state = [for (final item in state) item.id == id ? change(item) : item];
  }

  Future<void> _run() async {
    _isRunning = true;
    final account = ref.read(currentUserProvider.notifier);
    // The plan or the free space may have changed on the website
    await account.refresh();
    while (true) {
      final item = state
          .where((item) => item.status == UploadState.waiting)
          .firstOrNull;
      if (item == null) break;

      // Said at once, rather than after sending a file that will be refused
      final tooMuch = checkLimits(
        item.file,
        ref.read(currentUserProvider).value,
      );
      if (tooMuch != null) {
        _fail(item.id, tooMuch);
        continue;
      }

      _change(item.id, (it) => it.copyWith(status: UploadState.uploading));
      final token = CancelToken();
      _sending = token;
      _sendingId = item.id;
      try {
        await ref.read(uploadFileProvider)(
          item.file,
          folderId: item.folderId,
          cancel: token,
          onProgress: (fraction) =>
              _change(item.id, (it) => it.copyWith(fraction: fraction)),
        );
        _change(item.id, (it) => it.copyWith(status: UploadState.done));
        await account.refresh();
      } on ApiError catch (error) {
        _fail(item.id, error.message);
      } on FileSystemException {
        _fail(item.id, "The file couldn't be read");
      }
    }
    _sending = null;
    _sendingId = null;
    _isRunning = false;
    // Every open screen, as folder counts change too
    ref.invalidate(driveProvider);
  }

  void _fail(int id, String problem) {
    _change(
      id,
      (it) => it.copyWith(status: UploadState.failed, problem: problem),
    );
  }
}

final uploadsProvider = NotifierProvider<Uploads, List<UploadItem>>(
  Uploads.new,
);
