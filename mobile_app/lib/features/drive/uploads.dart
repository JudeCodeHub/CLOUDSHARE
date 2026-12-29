import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_error.dart';
import 'drive_contents.dart';
import 'picked_file.dart';
import 'upload.dart';

// The file being sent, its place in the batch and how far the batch is
typedef UploadStatus = ({String name, int number, int total, int percent});

// Null while nothing is uploading
class Uploads extends Notifier<UploadStatus?> {
  @override
  UploadStatus? build() => null;

  // Sends the files one after another; answers with what to tell the user
  Future<String> send(List<PickedFile> files, {String? folderId}) async {
    if (state != null) return 'Wait for the current upload to finish';

    final upload = ref.read(uploadFileProvider);
    final allBytes = files.fold(0, (sum, file) => sum + file.size);
    var bytesBefore = 0;

    var message = files.length == 1
        ? 'Uploaded ${files.single.name}'
        : 'Uploaded ${files.length} files';

    for (final (index, file) in files.indexed) {
      void show(double fraction) {
        final sent = bytesBefore + fraction * file.size;
        state = (
          name: file.name,
          number: index + 1,
          total: files.length,
          percent: allBytes == 0 ? 0 : (sent * 100 / allBytes).floor(),
        );
      }

      show(0);
      try {
        await upload(file, folderId: folderId, onProgress: show);
      } on ApiError catch (error) {
        message = "Couldn't upload ${file.name}: ${error.message}";
        break;
      }
      bytesBefore += file.size;
    }

    state = null;
    // Every open screen, as folder counts change too
    ref.invalidate(driveProvider);
    return message;
  }
}

final uploadsProvider = NotifierProvider<Uploads, UploadStatus?>(Uploads.new);
