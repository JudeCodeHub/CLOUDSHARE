import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/overlays.dart';
import '../../widgets/user_avatar.dart';
import '../auth/current_user.dart';
import '../auth/validators.dart';

// The picture and password come in the next steps
class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  final _form = GlobalKey<FormState>();
  late final _name = TextEditingController(
    text: ref.read(currentUserProvider).value?.name,
  );
  bool _isSaving = false;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _saveName() async {
    if (_isSaving || !_form.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _isSaving = true);
    var message = 'Name saved';
    try {
      await ref
          .read(apiClientProvider)
          .patch<void>('/auth/profile', data: {'name': _name.text.trim()});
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
    final user = ref.watch(currentUserProvider).value;

    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Center(child: UserAvatar(user: user, radius: 48)),
          const SizedBox(height: 20),
          Form(
            key: _form,
            child: AppTextField(
              label: 'Name',
              icon: LucideIcons.user,
              controller: _name,
              validator: checkName,
              textInputAction: TextInputAction.done,
              onSubmitted: (_) => _saveName(),
            ),
          ),
          const SizedBox(height: 14),
          AppButton(
            label: 'Save name',
            kind: AppButtonKind.soft,
            isLoading: _isSaving,
            onPressed: _saveName,
          ),
        ],
      ),
    );
  }
}
