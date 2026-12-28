import 'package:material_ui/material_ui.dart';

import '../../widgets/app_button.dart';
import '../../widgets/app_logo.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/state_views.dart';

// Shows the new widgets until navigation arrives in step 28
class DriveScreen extends StatefulWidget {
  const DriveScreen({super.key});

  @override
  State<DriveScreen> createState() => _DriveScreenState();
}

class _DriveScreenState extends State<DriveScreen> {
  final _form = GlobalKey<FormState>();
  bool _isLoading = false;
  String _sample = 'Forms';

  Future<void> _pretendToLoad() async {
    setState(() => _isLoading = true);
    await Future<void>.delayed(const Duration(seconds: 2));
    if (mounted) setState(() => _isLoading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('CloudShare')),
      body: Column(
        children: [
          SegmentedButton<String>(
            showSelectedIcon: false,
            segments: [
              for (final name in ['Forms', 'Empty', 'Error', 'Loading'])
                ButtonSegment(value: name, label: Text(name)),
            ],
            selected: {_sample},
            onSelectionChanged: (value) =>
                setState(() => _sample = value.single),
          ),
          Expanded(child: _sampleView()),
        ],
      ),
    );
  }

  Widget _sampleView() {
    return switch (_sample) {
      'Empty' => const EmptyView(
        icon: Icons.cloud_upload_outlined,
        title: 'Your drive is empty',
        message: 'Tap + to add your first file or folder.',
      ),
      'Error' => ErrorView(
        icon: Icons.wifi_off,
        title: 'No connection',
        message: 'Check your internet, then try again.',
        onRetry: () => setState(() => _sample = 'Loading'),
      ),
      'Loading' => const LoadingView(),
      _ => _forms(),
    };
  }

  Widget _forms() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Center(child: AppLogo(width: 120)),
        const SizedBox(height: 32),
        Form(
          key: _form,
          child: Column(
            spacing: 14,
            children: [
              AppTextField(
                label: 'Email',
                hint: 'you@example.com',
                icon: Icons.mail_outline,
                keyboardType: TextInputType.emailAddress,
                validator: (value) =>
                    (value ?? '').contains('@') ? null : 'Enter a valid email',
              ),
              AppTextField(
                label: 'Password',
                hint: 'At least 8 characters',
                icon: Icons.lock_outline,
                isPassword: true,
                validator: (value) => (value ?? '').length >= 8
                    ? null
                    : 'Use at least 8 characters',
              ),
              AppButton(
                label: 'Check the fields',
                onPressed: () => _form.currentState?.validate(),
              ),
            ],
          ),
        ),
        const SizedBox(height: 32),
        AppButton(
          label: 'Tap to see loading',
          isLoading: _isLoading,
          onPressed: _pretendToLoad,
        ),
        const SizedBox(height: 12),
        AppButton(
          label: 'Secondary',
          kind: AppButtonKind.secondary,
          icon: Icons.login,
          onPressed: () {},
        ),
        const SizedBox(height: 12),
        AppButton(label: 'Soft', kind: AppButtonKind.soft, onPressed: () {}),
        const SizedBox(height: 12),
        AppButton(
          label: 'Danger',
          kind: AppButtonKind.danger,
          icon: Icons.delete_outline,
          onPressed: () {},
        ),
      ],
    );
  }
}
