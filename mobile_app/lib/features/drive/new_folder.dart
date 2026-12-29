import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/overlays.dart';
import 'drive_contents.dart';
import 'folder_look.dart';
import 'look_picker.dart';

// Asks for a name, colour and icon, then makes the folder inside parentId
Future<void> showNewFolderSheet(BuildContext context, {String? parentId}) {
  return showAppSheet<void>(
    context,
    title: 'New folder',
    children: [_NewFolderForm(parentId: parentId)],
  );
}

// The same rules as the server
String? _checkFolderName(String? value) {
  final name = value?.trim() ?? '';
  if (name.isEmpty) return 'Name is required';
  if (name.length > 255) return 'Name is too long';
  return null;
}

class _NewFolderForm extends ConsumerStatefulWidget {
  const _NewFolderForm({this.parentId});

  final String? parentId;

  @override
  ConsumerState<_NewFolderForm> createState() => _NewFolderFormState();
}

class _NewFolderFormState extends ConsumerState<_NewFolderForm> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController();
  String _color = 'green';
  String _icon = 'Folder';
  String? _problem;
  bool _isSaving = false;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _create() async {
    if (_isSaving || !_form.currentState!.validate()) return;
    setState(() {
      _isSaving = true;
      _problem = null;
    });
    // Still works if the sheet is closed before the server answers
    final container = ProviderScope.containerOf(context);
    try {
      await ref
          .read(apiClientProvider)
          .post<void>(
            '/folders',
            data: {
              'name': _name.text.trim(),
              'parent_id': widget.parentId,
              'icon': _icon,
              'color': _color,
            },
          );
      // Every open screen, as the folder above now has one more item
      container.invalidate(driveProvider);
      if (mounted) Navigator.pop(context);
    } on DioException catch (error) {
      if (!mounted) return;
      setState(() {
        _isSaving = false;
        _problem = ApiError.from(error).message;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Form(
      key: _form,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 12,
        children: [
          AppTextField(
            label: 'Name',
            hint: 'Folder name',
            icon: folderIcon(_icon),
            controller: _name,
            validator: _checkFolderName,
            textInputAction: TextInputAction.done,
            onSubmitted: (_) => _create(),
          ),
          ColorRow(
            chosen: _color,
            onChosen: (color) => setState(() => _color = color),
          ),
          IconGrid(
            chosen: _icon,
            color: folderColor(_color),
            onChosen: (icon) => setState(() => _icon = icon),
          ),
          if (_problem case final problem?)
            Text(
              problem,
              textAlign: TextAlign.center,
              style: TextStyle(color: theme.colorScheme.error),
            ),
          AppButton(
            label: 'Create folder',
            isLoading: _isSaving,
            onPressed: _create,
          ),
        ],
      ),
    );
  }
}
