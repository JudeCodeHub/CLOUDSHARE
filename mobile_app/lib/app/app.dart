import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../features/settings/theme_choice.dart';
import 'router.dart';
import 'theme.dart';

// The root of the app
class CloudShareApp extends ConsumerWidget {
  const CloudShareApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp.router(
      title: 'CloudShare',
      theme: lightTheme(),
      darkTheme: darkTheme(),
      themeMode: ref.watch(themeChoiceProvider),
      routerConfig: ref.watch(routerProvider),
    );
  }
}
