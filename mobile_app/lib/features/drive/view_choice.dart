import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';

// True when files show as picture tiles instead of rows
class GridChoice extends Notifier<bool> {
  GridChoice([this.marker]);

  // Exists while grid is chosen; without one the choice stays in memory
  final File? marker;

  @override
  bool build() => marker?.existsSync() ?? false;

  void toggle() {
    state = !state;
    final file = marker;
    if (file == null) return;
    if (state) {
      file.createSync(recursive: true);
    } else if (file.existsSync()) {
      file.deleteSync();
    }
  }
}

final gridChoiceProvider = NotifierProvider<GridChoice, bool>(GridChoice.new);
