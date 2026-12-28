import 'package:material_ui/material_ui.dart';

import '../../widgets/app_logo.dart';

// Empty for now; files and folders come in phase 5
class DriveScreen extends StatelessWidget {
  const DriveScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('CloudShare')),
      body: const Center(child: AppLogo(width: 120)),
    );
  }
}
