import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/overlays.dart';
import 'auth_header.dart';
import 'auth_page.dart';
import 'google_button.dart';
import 'submit_auth.dart';
import 'validators.dart';

class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key});

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _isSending = false;

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _signUp() async {
    if (_isSending || !_form.currentState!.validate()) return;
    setState(() => _isSending = true);
    final problem = await submitAuth(ref, '/auth/register', {
      'name': _name.text.trim(),
      'email': _email.text.trim(),
      'password': _password.text,
    });
    if (!mounted) return;
    setState(() => _isSending = false);
    if (problem != null) showMessage(context, problem.message);
  }

  @override
  Widget build(BuildContext context) {
    return AuthPage(
      formKey: _form,
      children: [
        const AuthHeader(
          title: 'Create account',
          subtitle: '1 GB of free storage.',
        ),
        const SizedBox(height: 24),
        AppTextField(
          label: 'Name',
          hint: 'Your name',
          icon: LucideIcons.user,
          controller: _name,
          validator: checkName,
          keyboardType: TextInputType.name,
          textInputAction: TextInputAction.next,
          autofillHints: const [AutofillHints.name],
        ),
        const SizedBox(height: 16),
        AppTextField(
          label: 'Email',
          hint: 'you@example.com',
          icon: LucideIcons.mail,
          controller: _email,
          validator: checkEmail,
          keyboardType: TextInputType.emailAddress,
          textInputAction: TextInputAction.next,
          autofillHints: const [AutofillHints.email],
        ),
        const SizedBox(height: 16),
        AppTextField(
          label: 'Password',
          hint: 'At least 8 characters',
          icon: LucideIcons.lock,
          controller: _password,
          validator: checkNewPassword,
          isPassword: true,
          textInputAction: TextInputAction.done,
          autofillHints: const [AutofillHints.newPassword],
          onSubmitted: (_) => _signUp(),
        ),
        const SizedBox(height: 24),
        AppButton(
          label: 'Create account',
          onPressed: _signUp,
          isLoading: _isSending,
        ),
        const GoogleButton(),
        const Spacer(),
        const SizedBox(height: 16),
        AuthSwitchLink(
          question: 'Have an account?',
          action: 'Log in',
          onPressed: () => context.pushReplacement(Routes.login),
        ),
      ],
    );
  }
}
