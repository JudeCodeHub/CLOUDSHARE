import 'package:material_ui/material_ui.dart';

import 'app_button.dart';

// A panel from the bottom, with a title above its content
Future<T?> showAppSheet<T>(
  BuildContext context, {
  required String title,
  required List<Widget> children,
}) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (context) => SafeArea(
      child: SingleChildScrollView(
        // Stays above the keyboard
        padding: EdgeInsets.fromLTRB(
          16,
          0,
          16,
          16 + MediaQuery.viewInsetsOf(context).bottom,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(title, style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 8),
            ...children,
          ],
        ),
      ),
    ),
  );
}

// True only when the action button is tapped
Future<bool> confirmAction(
  BuildContext context, {
  required String title,
  required String message,
  required String actionLabel,
  bool isDangerous = false,
}) async {
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: Text(title),
      content: Text(message),
      actions: [
        Row(
          spacing: 10,
          children: [
            Expanded(
              child: AppButton(
                label: 'Cancel',
                kind: AppButtonKind.secondary,
                onPressed: () => Navigator.pop(context, false),
              ),
            ),
            Expanded(
              child: AppButton(
                label: actionLabel,
                kind: isDangerous
                    ? AppButtonKind.danger
                    : AppButtonKind.primary,
                onPressed: () => Navigator.pop(context, true),
              ),
            ),
          ],
        ),
      ],
    ),
  );
  return confirmed ?? false;
}

// A short message at the bottom; it replaces the one already showing
void showMessage(
  BuildContext context,
  String message, {
  String? actionLabel,
  VoidCallback? onAction,
}) {
  final hasAction = actionLabel != null && onAction != null;
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        content: Text(message),
        // Also goes away by itself when it has a button
        persist: false,
        action: hasAction
            ? SnackBarAction(label: actionLabel, onPressed: onAction)
            : null,
      ),
    );
}
