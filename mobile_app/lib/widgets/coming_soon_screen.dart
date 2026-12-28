import 'package:material_ui/material_ui.dart';

import 'app_logo.dart';

// Stands in for a screen that isn't built yet
class ComingSoonScreen extends StatelessWidget {
  const ComingSoonScreen({super.key, required this.title});

  final String title;
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Center(child: AppLogo(width: 96)),
          const SizedBox(height: 16),
          const Text('Coming soon', textAlign: TextAlign.center),
        ],
      ),
    );
  }
}
