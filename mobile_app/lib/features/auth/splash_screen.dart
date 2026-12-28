import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../widgets/app_logo.dart';
import '../../widgets/state_views.dart';
import 'current_user.dart';

// Shown while the app finds out if you're logged in
class SplashScreen extends ConsumerWidget {
  const SplashScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(currentUserProvider);
    final failed = user.hasError && !user.isLoading;

    return Scaffold(
      body: SafeArea(
        child: failed
            ? ErrorView(
                title: "Can't connect",
                icon: LucideIcons.wifiOff,
                message: '${user.error}',
                onRetry: () => ref.invalidate(currentUserProvider),
              )
            : Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const AppLogo(width: 96),
                    const SizedBox(height: 16),
                    Text(
                      'CloudShare',
                      style: Theme.of(context).textTheme.headlineMedium,
                    ),
                    const SizedBox(height: 32),
                    const CircularProgressIndicator(semanticsLabel: 'Loading'),
                  ],
                ),
              ),
      ),
    );
  }
}
