import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_error.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/overlays.dart';
import '../auth/current_user.dart';

class DeleteAccountScreen extends ConsumerStatefulWidget {
  const DeleteAccountScreen({super.key});

  @override
  ConsumerState<DeleteAccountScreen> createState() =>
      _DeleteAccountScreenState();
}

class _DeleteAccountScreenState extends ConsumerState<DeleteAccountScreen> {
  final _form = GlobalKey<FormState>();
  final _value = TextEditingController();
  bool _isDeleting = false;

  @override
  void dispose() {
    _value.dispose();
    super.dispose();
  }

  Future<void> _delete() async {
    if (_isDeleting || !_form.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _isDeleting = true);
    final user = ref.read(currentUserProvider).value!;
    try {
      // The router then opens Log in
      await ref.read(currentUserProvider.notifier).deleteAccount({
        user.hasPassword ? 'password' : 'email': _value.text,
      });
    } on ApiError catch (error) {
      if (!mounted) return;
      setState(() => _isDeleting = false);
      showMessage(context, error.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final user = ref.watch(currentUserProvider).value;
    final hasPassword = user?.hasPassword ?? true;
    final danger = theme.colorScheme.error;

    return Scaffold(
      appBar: AppBar(title: const Text('Delete account')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            margin: EdgeInsets.zero,
            shape: RoundedRectangleBorder(
              side: BorderSide(color: danger),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                spacing: 12,
                children: [
                  Icon(LucideIcons.triangleAlert, color: danger),
                  Expanded(
                    child: Text(
                      'All your files, folders and links will be deleted '
                      'forever.',
                      style: TextStyle(color: danger),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 20),
          Form(
            key: _form,
            child: AppTextField(
              label: hasPassword ? 'Your password' : 'Type ${user?.email}',
              icon: hasPassword ? LucideIcons.lock : LucideIcons.mail,
              isPassword: hasPassword,
              keyboardType: hasPassword ? null : TextInputType.emailAddress,
              controller: _value,
              validator: (value) => (value ?? '').isEmpty
                  ? '${hasPassword ? 'Password' : 'Email'} is required'
                  : null,
              textInputAction: TextInputAction.done,
            ),
          ),
          const SizedBox(height: 14),
          AppButton(
            label: 'Delete my account',
            kind: AppButtonKind.danger,
            isLoading: _isDeleting,
            onPressed: _delete,
          ),
          const SizedBox(height: 10),
          AppButton(
            label: 'Keep my account',
            kind: AppButtonKind.secondary,
            onPressed: () => context.pop(),
          ),
        ],
      ),
    );
  }
}
