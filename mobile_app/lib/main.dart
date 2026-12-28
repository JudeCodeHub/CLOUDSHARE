import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import 'app/app.dart';

void main() {
  // Holds the app's shared state
  runApp(const ProviderScope(child: CloudShareApp()));
}
