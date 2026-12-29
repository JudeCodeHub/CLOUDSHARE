import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/overlays.dart';
import 'drive_contents.dart';
import 'drive_folder.dart';
import 'folder_look.dart';
import 'folder_path.dart';
import 'item_name.dart';
import 'look_picker.dart';

// Asks for a name, colour and icon, then makes the folder inside parentId
Future<void> showNewFolderSheet(BuildContext context, {String? parentId}) {
  return showAppSheet<void>(
    context,
    title: 'New folder',
    children: [_FolderForm(parentId: parentId)],
  );
}

// The same form, filled in, to change a folder's name, colour or icon
Future<void> showEditFolderSheet(BuildContext context, DriveFolder folder) {
  return showAppSheet<void>(
    context,
    title: 'Edit folder',
    children: [_FolderForm(folder: folder)],
  );
}

class _FolderForm extends ConsumerStatefulWidget {
  const _FolderForm({this.parentId, this.folder});

  final String? parentId;
  // Null while making a new one
  final DriveFolder? folder;

  @override
  ConsumerState<_FolderForm> createState() => _FolderFormState();
}

class _FolderFormState extends ConsumerState<_FolderForm> {
  final _form = GlobalKey<FormState>();
  late final _name = TextEditingController(text: widget.folder?.name);
  late String _color = widget.folder?.color ?? 'green';
  late String _icon = widget.folder?.icon ?? 'Folder';
  String? _problem;
  bool _isSaving = false;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_isSaving || !_form.currentState!.validate()) return;
    setState(() {
      _isSaving = true;
      _problem = null;
    });
    // Still works if the sheet is closed before the server answers
    final container = ProviderScope.containerOf(context);
    final api = ref.read(apiClientProvider);
    final look = {'name': _name.text.trim(), 'icon': _icon, 'color': _color};
    try {
      if (widget.folder case final folder?) {
        await api.patch<void>('/folders/${folder.id}/rename', data: look);
      } else {
        await api.post<void>(
          '/folders',
          data: {...look, 'parent_id': widget.parentId},
        );
      }
      // Every open screen, including titles that show the folder's name
      container.invalidate(driveProvider);
      container.invalidate(folderPathProvider);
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
            validator: checkItemName,
            textInputAction: TextInputAction.done,
            onSubmitted: (_) => _save(),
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
            label: widget.folder == null ? 'Create folder' : 'Save',
            isLoading: _isSaving,
            onPressed: _save,
          ),
        ],
      ),
    );
  }
}
