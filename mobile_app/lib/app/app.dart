import 'package:material_ui/material_ui.dart';

import '../features/drive/drive_screen.dart';
import 'theme.dart';

// The root of the app
class CloudShareApp extends StatelessWidget {
  const CloudShareApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'CloudShare',
      theme: lightTheme(),
      // Follows the phone's setting until Settings offers a choice
      darkTheme: darkTheme(),
      home: const DriveScreen(),
    );
  }
}
