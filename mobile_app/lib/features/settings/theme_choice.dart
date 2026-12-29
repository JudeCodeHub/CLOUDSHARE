import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

// Light, dark, or whatever the phone is set to
class ThemeChoice extends Notifier<ThemeMode> {
  ThemeChoice([this.store]);

  // Holds the choice; without one it stays in memory
  final File? store;

  @override
  ThemeMode build() {
    final file = store;
    if (file == null || !file.existsSync()) return ThemeMode.system;
    final saved = file.readAsStringSync();
    return ThemeMode.values.firstWhere(
      (mode) => mode.name == saved,
      orElse: () => ThemeMode.system,
    );
  }

  void choose(ThemeMode mode) {
    state = mode;
    store?.writeAsStringSync(mode.name);
  }
}

final themeChoiceProvider = NotifierProvider<ThemeChoice, ThemeMode>(
  ThemeChoice.new,
);
