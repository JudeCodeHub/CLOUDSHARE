import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../core/server_health.dart';
import 'app_button.dart';

// A temporary check that the phone reaches the server
class ServerStatus extends ConsumerWidget {
  const ServerStatus({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final health = ref.watch(serverHealthProvider);
    final text = health.when(
      skipLoadingOnRefresh: false,
      loading: () => 'Checking the server...',
      data: (isUp) => isUp ? 'Server connected' : 'Server not reachable',
      error: (_, _) => 'Server not reachable',
    );

    return Column(
      spacing: 12,
      children: [
        Text(text, textAlign: TextAlign.center),
        AppButton(
          label: 'Check again',
          kind: AppButtonKind.secondary,
          icon: LucideIcons.refreshCw,
          onPressed: () => ref.invalidate(serverHealthProvider),
        ),
      ],
    );
  }
}
