import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../app/router.dart';
import 'app_button.dart';
import 'app_logo.dart';

// Stands in for a screen that isn't built yet
class ComingSoonScreen extends StatelessWidget {
  const ComingSoonScreen({
    super.key,
    required this.title,
    this.links = const [],
    this.footer,
  });

  final String title;
  // Each one is a button label and the address it opens
  final List<(String, String)> links;
  final Widget? footer;

  void _open(BuildContext context, String path) {
    // These two replace the history instead of adding to it
    if (path == Routes.drive || path == Routes.welcome) {
      context.go(path);
    } else {
      context.push(path);
    }
  }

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
          for (final (label, path) in links) ...[
            const SizedBox(height: 12),
            AppButton(label: label, onPressed: () => _open(context, path)),
          ],
          if (footer != null) ...[const SizedBox(height: 24), footer!],
        ],
      ),
    );
  }
}
