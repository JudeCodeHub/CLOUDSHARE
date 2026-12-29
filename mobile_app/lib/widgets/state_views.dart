import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../core/api_error.dart';
import 'app_button.dart';

// For a screen with nothing to show
class EmptyView extends StatelessWidget {
  const EmptyView({
    super.key,
    required this.icon,
    required this.title,
    required this.message,
    this.action,
  });

  final IconData icon;
  final String title;
  final String message;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    // Scrolls when the screen is too short, such as with the keyboard open
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          spacing: 14,
          children: [
            CircleAvatar(
              radius: 42,
              backgroundColor: theme.colorScheme.primaryContainer,
              foregroundColor: theme.colorScheme.onPrimaryContainer,
              child: Icon(icon, size: 38),
            ),
            Text(
              title,
              textAlign: TextAlign.center,
              style: theme.textTheme.titleLarge?.copyWith(fontSize: 19),
            ),
            Text(
              message,
              textAlign: TextAlign.center,
              style: theme.textTheme.bodyMedium?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
            ?action,
          ],
        ),
      ),
    );
  }
}

// For something that failed, with a way to try again
class ErrorView extends StatelessWidget {
  const ErrorView({
    super.key,
    required this.message,
    required this.onRetry,
    this.title = 'Something went wrong',
    this.icon = LucideIcons.circleAlert,
  });

  // Says when it was the connection that failed, lost or too slow
  factory ErrorView.of(
    Object error, {
    Key? key,
    required VoidCallback onRetry,
  }) {
    final isOffline = error is ApiError && error.isOffline;
    return ErrorView(
      key: key,
      title: isOffline ? 'No connection' : 'Something went wrong',
      icon: isOffline ? LucideIcons.wifiOff : LucideIcons.circleAlert,
      message: '$error',
      onRetry: onRetry,
    );
  }

  final String title;
  final String message;
  final IconData icon;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return EmptyView(
      icon: icon,
      title: title,
      message: message,
      action: SizedBox(
        width: double.infinity,
        child: AppButton(
          label: 'Try again',
          icon: LucideIcons.refreshCw,
          onPressed: onRetry,
        ),
      ),
    );
  }
}

class LoadingView extends StatelessWidget {
  const LoadingView({super.key});

  @override
  Widget build(BuildContext context) {
    return const Center(
      child: CircularProgressIndicator(semanticsLabel: 'Loading'),
    );
  }
}
