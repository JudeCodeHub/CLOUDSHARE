import 'package:material_ui/material_ui.dart';

enum AppButtonKind { primary, secondary, soft, danger }

// The app's button; it can't be tapped while loading
class AppButton extends StatelessWidget {
  const AppButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.kind = AppButtonKind.primary,
    this.icon,
    this.leading,
    this.isLoading = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final AppButtonKind kind;
  final IconData? icon;
  // A picture before the label, when an icon can't show it
  final Widget? leading;
  final bool isLoading;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final onTap = isLoading ? null : onPressed;
    final content = _content();

    return switch (kind) {
      AppButtonKind.primary => FilledButton(onPressed: onTap, child: content),
      AppButtonKind.secondary => OutlinedButton(
        onPressed: onTap,
        child: content,
      ),
      AppButtonKind.soft => FilledButton(
        onPressed: onTap,
        style: FilledButton.styleFrom(
          backgroundColor: colors.primaryContainer,
          foregroundColor: colors.onPrimaryContainer,
        ),
        child: content,
      ),
      AppButtonKind.danger => FilledButton(
        onPressed: onTap,
        style: FilledButton.styleFrom(
          backgroundColor: colors.error,
          foregroundColor: colors.onError,
        ),
        child: content,
      ),
    };
  }

  Widget _content() {
    if (isLoading) {
      return Builder(
        builder: (context) => SizedBox.square(
          dimension: 20,
          child: CircularProgressIndicator(
            strokeWidth: 2.5,
            color: DefaultTextStyle.of(context).style.color,
            semanticsLabel: '$label, loading',
          ),
        ),
      );
    }
    return Row(
      mainAxisSize: MainAxisSize.min,
      spacing: 10,
      children: [
        ?leading,
        if (icon != null) Icon(icon, size: 20),
        // Large text goes onto a second line instead of being cut off
        Flexible(child: Text(label, textAlign: TextAlign.center)),
      ],
    );
  }
}
