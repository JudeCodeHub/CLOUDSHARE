import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/overlays.dart';
import '../../widgets/user_avatar.dart';
import '../auth/current_user.dart';
import 'avatar.dart';

enum _Choice {
  gallery('Choose a photo', LucideIcons.image),
  camera('Take a photo', LucideIcons.camera),
  remove('Remove picture', LucideIcons.trash2);

  const _Choice(this.label, this.icon);

  final String label;
  final IconData icon;
}

// The picture with a camera button to change or remove it
class AvatarEditor extends ConsumerStatefulWidget {
  const AvatarEditor({super.key});

  @override
  ConsumerState<AvatarEditor> createState() => _AvatarEditorState();
}

class _AvatarEditorState extends ConsumerState<AvatarEditor> {
  bool _isSaving = false;

  Future<void> _change() async {
    final hasPicture = ref.read(currentUserProvider).value?.avatarUrl != null;
    final choice = await showAppSheet<_Choice>(
      context,
      title: 'Profile picture',
      children: [
        for (final choice in _Choice.values)
          if (choice != _Choice.remove || hasPicture)
            Builder(
              builder: (sheet) => ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Icon(choice.icon, size: 22),
                title: Text(choice.label),
                onTap: () => Navigator.pop(sheet, choice),
              ),
            ),
      ],
    );
    if (choice == null || !mounted) return;

    try {
      if (choice == _Choice.remove) {
        await _save(
          () => ref.read(apiClientProvider).delete<void>('/auth/avatar'),
          'Picture removed',
        );
      } else {
        final path = await ref.read(pickAvatarProvider)(
          choice == _Choice.camera ? ImageSource.camera : ImageSource.gallery,
        );
        if (path == null || !mounted) return;
        await _save(
          () => ref.read(uploadAvatarProvider)(path),
          'Picture saved',
        );
      }
    } on PlatformException {
      if (mounted) showMessage(context, "Couldn't open that");
    }
  }

  // Sends the change, shows it, and says what happened
  Future<void> _save(Future<void> Function() send, String done) async {
    setState(() => _isSaving = true);
    var message = done;
    try {
      await send();
      if (!mounted) return;
      await ref.read(currentUserProvider.notifier).refresh();
    } on ApiError catch (error) {
      message = error.message;
    } on DioException catch (error) {
      message = ApiError.from(error).message;
    }
    if (!mounted) return;
    setState(() => _isSaving = false);
    showMessage(context, message);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final user = ref.watch(currentUserProvider).value;

    return Column(
      spacing: 8,
      children: [
        Stack(
          clipBehavior: Clip.none,
          alignment: Alignment.center,
          children: [
            UserAvatar(user: user, radius: 48),
            if (_isSaving)
              const CircularProgressIndicator(semanticsLabel: 'Saving picture'),
            Positioned(
              right: -10,
              bottom: -10,
              child: IconButton.filled(
                tooltip: 'Change picture',
                icon: const Icon(LucideIcons.camera, size: 17),
                onPressed: _isSaving ? null : _change,
              ),
            ),
          ],
        ),
        Text('JPG or PNG, up to 2 MB', style: theme.textTheme.bodySmall),
      ],
    );
  }
}
