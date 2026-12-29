import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../auth/current_user.dart';

// What is ticked in one folder; a null folderId means My Drive
typedef Selection = ({
  String? folderId,
  Set<String> files,
  Set<String> folders,
});

// Null while nothing is being selected
class SelectionChoice extends Notifier<Selection?> {
  @override
  Selection? build() {
    ref.watch(currentUserProvider.select((user) => user.value?.id));
    return null;
  }

  // Ticks or unticks; unticking the last one ends selecting
  void toggle(String? folderId, {String? fileId, String? folder}) {
    final current = state?.folderId == folderId ? state : null;
    final files = {...?current?.files};
    final folders = {...?current?.folders};
    if (fileId != null && !files.remove(fileId)) files.add(fileId);
    if (folder != null && !folders.remove(folder)) folders.add(folder);
    _set(folderId, files, folders);
  }

  // Ticks everything given, or unticks all if it already is
  void toggleAll(
    String? folderId, {
    required Set<String> files,
    required Set<String> folders,
  }) {
    final isAll =
        state != null &&
        state!.files.containsAll(files) &&
        state!.folders.containsAll(folders);
    _set(folderId, isAll ? {} : files, isAll ? {} : folders);
  }

  void clear() => state = null;

  void _set(String? folderId, Set<String> files, Set<String> folders) {
    state = files.isEmpty && folders.isEmpty
        ? null
        : (folderId: folderId, files: files, folders: folders);
  }
}

final selectionProvider = NotifierProvider<SelectionChoice, Selection?>(
  SelectionChoice.new,
);
