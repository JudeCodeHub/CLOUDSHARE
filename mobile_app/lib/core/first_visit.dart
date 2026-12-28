import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';

// True once someone has logged in on this phone
class HasLoggedIn extends Notifier<bool> {
  HasLoggedIn([this.marker]);

  // An empty file; without one the answer is only kept in memory
  final File? marker;

  @override
  bool build() => marker?.existsSync() ?? false;

  void remember() {
    if (state) return;
    state = true;
    marker?.createSync(recursive: true);
  }
}

final hasLoggedInProvider = NotifierProvider<HasLoggedIn, bool>(
  HasLoggedIn.new,
);
