import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import 'app/app.dart';
import 'core/cookie_store.dart';

Future<void> main() async {
  // Needed before asking Android for the app's folder
  WidgetsFlutterBinding.ensureInitialized();
  final cookieJar = await openCookieJar();

  // Holds the app's shared state
  runApp(
    ProviderScope(
      overrides: [cookieJarProvider.overrideWithValue(cookieJar)],
      child: const CloudShareApp(),
    ),
  );
}
