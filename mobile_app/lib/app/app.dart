import 'package:material_ui/material_ui.dart';

import '../features/drive/drive_screen.dart';

// The root of the app
class CloudShareApp extends StatelessWidget {
  const CloudShareApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(title: 'CloudShare', home: DriveScreen());
  }
}
