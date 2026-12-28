import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/overlays.dart';
import 'auth_header.dart';
import 'current_user.dart';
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
    try {
      await ref
          .read(apiClientProvider)
          .post<void>(
            '/auth/login',
            data: {'email': _email.text.trim(), 'password': _password.text},
          );
      if (!mounted) return;
      // Lets the phone offer to save the password
      TextInput.finishAutofillContext();
      // The router opens the drive once the user has loaded
      ref.invalidate(currentUserProvider);
      await ref.read(currentUserProvider.future);
    } on DioException catch (error) {
      _show(ApiError.from(error));
    } on ApiError catch (error) {
      _show(error);
    } finally {
      if (mounted) setState(() => _isSending = false);
    }
  }

  void _show(ApiError error) {
    if (mounted) showMessage(context, error.message);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(),
      body: SafeArea(
        // Fills the screen, and scrolls when the keyboard is open
        child: CustomScrollView(
          slivers: [
            SliverFillRemaining(
              hasScrollBody: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 0, 24, 8),
                child: _formFields(context),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _formFields(BuildContext context) {
    return Form(
      key: _form,
      child: AutofillGroup(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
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
            AppButton(
              label: 'Log in',
              onPressed: _logIn,
              isLoading: _isSending,
            ),
            const Spacer(),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Flexible(child: Text('New here?')),
                TextButton(
                  onPressed: () => context.pushReplacement(Routes.register),
                  child: const Text('Create account'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
