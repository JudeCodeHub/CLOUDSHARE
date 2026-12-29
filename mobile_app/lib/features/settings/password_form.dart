import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/overlays.dart';
import '../auth/current_user.dart';
import '../auth/validators.dart';

// Changes the password, or sets the first one after signing up with Google
class PasswordForm extends ConsumerStatefulWidget {
  const PasswordForm({super.key});

  @override
  ConsumerState<PasswordForm> createState() => _PasswordFormState();
}

class _PasswordFormState extends ConsumerState<PasswordForm> {
  final _form = GlobalKey<FormState>();
  final _current = TextEditingController();
  final _new = TextEditingController();
  bool _isSaving = false;

  @override
  void dispose() {
    _current.dispose();
    _new.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_isSaving || !_form.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _isSaving = true);
    final hasPassword = ref.read(currentUserProvider).value!.hasPassword;
    var message =
        'Password ${hasPassword ? 'changed' : 'set'}. '
        'Other devices were logged out.';
    try {
      await ref
          .read(apiClientProvider)
          .post<void>(
            '/auth/password',
            data: {
              if (hasPassword) 'current_password': _current.text,
              'new_password': _new.text,
            },
          );
      _current.clear();
      _new.clear();
      await ref.read(currentUserProvider.notifier).refresh();
    } on DioException catch (error) {
      message = ApiError.from(error).message;
    }
    if (!mounted) return;
    setState(() => _isSaving = false);
    showMessage(context, message);
  }

  @override
  Widget build(BuildContext context) {
    final hasPassword =
        ref.watch(currentUserProvider).value?.hasPassword ?? true;

    return Form(
      key: _form,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 14,
        children: [
          if (hasPassword)
            AppTextField(
              label: 'Current password',
              icon: LucideIcons.lock,
              isPassword: true,
              controller: _current,
              validator: checkPassword,
              textInputAction: TextInputAction.next,
            ),
          AppTextField(
            label: 'New password',
            hint: 'At least 8 characters',
            icon: LucideIcons.keyRound,
            isPassword: true,
            controller: _new,
            validator: checkNewPassword,
            textInputAction: TextInputAction.done,
            onSubmitted: (_) => _save(),
          ),
          AppButton(
            label: hasPassword ? 'Change password' : 'Set a password',
            isLoading: _isSaving,
            onPressed: _save,
          ),
        ],
      ),
    );
  }
}
