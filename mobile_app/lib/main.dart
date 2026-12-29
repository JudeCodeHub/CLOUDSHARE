import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:path_provider/path_provider.dart';

import 'app/app.dart';
import 'core/cookie_store.dart';
import 'core/first_visit.dart';
import 'features/drive/live_sync.dart';
import 'features/drive/sort_order.dart';
import 'features/drive/view_choice.dart';
import 'features/settings/theme_choice.dart';

Future<void> main() async {
  // Needed before asking Android for the app's folder
  WidgetsFlutterBinding.ensureInitialized();
  // This folder is private to the app
  final folder = (await getApplicationSupportDirectory()).path;

  // Holds the app's shared state
  runApp(
    ProviderScope(
      overrides: [
        cookieJarProvider.overrideWithValue(savedCookieJar(folder)),
        hasLoggedInProvider.overrideWith(
          () => HasLoggedIn(File('$folder/has_logged_in')),
        ),
        gridChoiceProvider.overrideWith(
          () => GridChoice(File('$folder/grid_view')),
        ),
        themeChoiceProvider.overrideWith(
          () => ThemeChoice(File('$folder/theme')),
        ),
        sortChoiceProvider.overrideWith(
          () => SortChoice(File('$folder/sort_order')),
        ),
      ],
      child: const LiveSync(child: CloudShareApp()),
    ),
  );
}
