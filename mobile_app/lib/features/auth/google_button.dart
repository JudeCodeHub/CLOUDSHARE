import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/app_button.dart';
import '../../widgets/overlays.dart';
import 'google_id_token.dart';
import 'submit_auth.dart';

// The "or" line and "Continue with Google"
class GoogleButton extends ConsumerStatefulWidget {
  const GoogleButton({super.key});

  @override
  ConsumerState<GoogleButton> createState() => _GoogleButtonState();
}

class _GoogleButtonState extends ConsumerState<GoogleButton> {
  bool _isBusy = false;

  Future<void> _continue() async {
    if (_isBusy) return;
    setState(() => _isBusy = true);
    // Kept, because this screen is gone once the drive opens
    final messenger = ScaffoldMessenger.of(context);
    var isLinked = false;
    ApiError? problem;
    try {
      final idToken = await _pickToken();
      if (idToken != null && mounted) {
        problem = await submitAuth(ref, '/auth/google/mobile', {
          'id_token': idToken,
        }, onReply: (reply) => isLinked = reply['linked'] == true);
      }
    } on DioException catch (error) {
      problem = ApiError.from(error);
    } on ApiError catch (error) {
      problem = error;
    }
    if (isLinked) {
      messenger.showSnackBar(
        const SnackBar(
          content: Text(
            'Your account now uses Google. The old password was removed.',
          ),
        ),
      );
    }
    if (!mounted) return;
    setState(() => _isBusy = false);
    if (problem != null) showMessage(context, problem.message);
  }

  // The server says which Google app this is
  Future<String?> _pickToken() async {
    final api = ref.read(apiClientProvider);
    final pickAccount = ref.read(googleIdTokenProvider);
    final response = await api.get<Map<String, dynamic>>('/features');
    final clientId = response.data?['google_client_id'] as String?;
    if (clientId == null) {
      throw const ApiError('Google login is not available');
    }
    return pickAccount(clientId);
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 12),
          child: Row(
            spacing: 12,
            children: [
              const Expanded(child: Divider()),
              Text('or', style: TextStyle(color: colors.onSurfaceVariant)),
              const Expanded(child: Divider()),
            ],
          ),
        ),
        AppButton(
          label: 'Continue with Google',
          kind: AppButtonKind.secondary,
          leading: Image.asset('assets/images/google.png', width: 20),
          onPressed: _continue,
          isLoading: _isBusy,
        ),
      ],
    );
  }
}
