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

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _form = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _isSending = false;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _logIn() async {
    if (_isSending || !_form.currentState!.validate()) return;
    setState(() => _isSending = true);
    final problem = await submitAuth(ref, '/auth/login', {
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
          title: 'Welcome back',
          subtitle: 'Log in to see your files.',
        ),
        const SizedBox(height: 24),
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
          icon: LucideIcons.lock,
          controller: _password,
          validator: checkPassword,
          isPassword: true,
          textInputAction: TextInputAction.done,
          autofillHints: const [AutofillHints.password],
          onSubmitted: (_) => _logIn(),
        ),
        Align(
          alignment: Alignment.centerRight,
          child: TextButton(
            onPressed: () => context.push(Routes.forgotPassword),
            child: const Text('Forgot password?'),
          ),
        ),
        const SizedBox(height: 8),
        AppButton(label: 'Log in', onPressed: _logIn, isLoading: _isSending),
        const GoogleButton(),
        const Spacer(),
        const SizedBox(height: 16),
        AuthSwitchLink(
          question: 'New here?',
          action: 'Create account',
          onPressed: () => context.pushReplacement(Routes.register),
        ),
      ],
    );
  }
}
