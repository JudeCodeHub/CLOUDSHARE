import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/overlays.dart';
import 'auth_header.dart';
import 'auth_page.dart';
import 'validators.dart';

class ForgotPasswordScreen extends ConsumerStatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  ConsumerState<ForgotPasswordScreen> createState() =>
      _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen> {
  final _form = GlobalKey<FormState>();
  final _email = TextEditingController();
  bool _isSending = false;
  bool _isSent = false;

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  Future<void> _sendLink() async {
    if (_isSending || !_form.currentState!.validate()) return;
    setState(() => _isSending = true);
    ApiError? problem;
    try {
      await ref
          .read(apiClientProvider)
          .post<void>(
            '/auth/forgot-password',
            data: {'email': _email.text.trim()},
          );
    } on DioException catch (error) {
      problem = ApiError.from(error);
    }
    if (!mounted) return;
    setState(() {
      _isSending = false;
      _isSent = problem == null;
    });
    if (problem != null) showMessage(context, problem.message);
  }

  @override
  Widget build(BuildContext context) {
    return AuthPage(
      formKey: _form,
      children: [
        const AuthHeader(
          title: 'Forgot password?',
          subtitle: "We'll email you a link to set a new one.",
        ),
        const SizedBox(height: 24),
        AppTextField(
          label: 'Email',
          hint: 'you@example.com',
          icon: LucideIcons.mail,
          controller: _email,
          validator: checkEmail,
          keyboardType: TextInputType.emailAddress,
          textInputAction: TextInputAction.done,
          autofillHints: const [AutofillHints.email],
          onSubmitted: (_) => _sendLink(),
        ),
        const SizedBox(height: 16),
        AppButton(
          label: 'Send link',
          onPressed: _sendLink,
          isLoading: _isSending,
        ),
        if (_isSent) ...[const SizedBox(height: 16), const _SentNote()],
      ],
    );
  }
}

class _SentNote extends StatelessWidget {
  const _SentNote();

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;

    // Screen readers say it as soon as it appears
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: colors.primaryContainer,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Row(
          spacing: 12,
          children: [
            Icon(LucideIcons.mailCheck, color: colors.onPrimaryContainer),
            Expanded(
              child: Text(
                'Check your email. The link opens the CloudShare website.',
                style: TextStyle(color: colors.onPrimaryContainer),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
