import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

// A labelled field; errors from the validator show below it
class AppTextField extends StatefulWidget {
  const AppTextField({
    super.key,
    required this.label,
    this.hint,
    this.icon,
    this.controller,
    this.validator,
    this.isPassword = false,
    this.keyboardType,
    this.textInputAction,
    this.autofillHints,
    this.onSubmitted,
  });

  final String label;
  final String? hint;
  final IconData? icon;
  final TextEditingController? controller;
  final FormFieldValidator<String>? validator;
  final bool isPassword;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final Iterable<String>? autofillHints;
  final ValueChanged<String>? onSubmitted;

  @override
  State<AppTextField> createState() => _AppTextFieldState();
}

class _AppTextFieldState extends State<AppTextField> {
  bool _isHidden = true;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isHidden = widget.isPassword && _isHidden;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 6,
      children: [
        // Read out with the field itself, so not twice
        ExcludeSemantics(
          child: Text(
            widget.label,
            style: theme.textTheme.bodySmall?.copyWith(
              fontSize: 13,
              fontWeight: FontWeight.w700,
              color: theme.colorScheme.onSurface,
            ),
          ),
        ),
        Semantics(
          label: widget.label,
          child: TextFormField(
            controller: widget.controller,
            validator: widget.validator,
            obscureText: isHidden,
            enableSuggestions: !widget.isPassword,
            autocorrect: false,
            keyboardType: widget.keyboardType,
            textInputAction: widget.textInputAction,
            autofillHints: widget.autofillHints,
            onFieldSubmitted: widget.onSubmitted,
            decoration: InputDecoration(
              hintText: widget.hint,
              prefixIcon: widget.icon == null
                  ? null
                  : Icon(widget.icon, size: 20),
              suffixIcon: widget.isPassword ? _eyeButton(isHidden) : null,
              errorMaxLines: 2,
            ),
          ),
        ),
      ],
    );
  }

  Widget _eyeButton(bool isHidden) {
    return IconButton(
      tooltip: isHidden ? 'Show password' : 'Hide password',
      icon: Icon(isHidden ? LucideIcons.eye : LucideIcons.eyeOff, size: 20),
      onPressed: () => setState(() => _isHidden = !_isHidden),
    );
  }
}
