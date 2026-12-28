import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../widgets/app_button.dart';
import '../auth/current_user.dart';

// Only Log out for now; the other rows come later
class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  bool _isLoggingOut = false;

  Future<void> _logOut() async {
    setState(() => _isLoggingOut = true);
    // The router then opens Welcome
    await ref.read(currentUserProvider.notifier).logOut();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          AppButton(
            label: 'Log out',
            kind: AppButtonKind.secondary,
            icon: LucideIcons.logOut,
            onPressed: _logOut,
            isLoading: _isLoggingOut,
          ),
        ],
      ),
    );
  }
}
