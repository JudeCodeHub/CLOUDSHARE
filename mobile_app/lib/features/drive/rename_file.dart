import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../widgets/app_button.dart';
import 'drive_contents.dart';
import 'drive_file.dart';
import 'item_name.dart';

Future<void> showRenameFile(BuildContext context, DriveFile file) {
  return showDialog<void>(
    context: context,
    builder: (context) => _RenameFileDialog(file),
  );
}

class _RenameFileDialog extends ConsumerStatefulWidget {
  const _RenameFileDialog(this.file);

  final DriveFile file;

  @override
  ConsumerState<_RenameFileDialog> createState() => _RenameFileDialogState();
}

class _RenameFileDialogState extends ConsumerState<_RenameFileDialog> {
  final _form = GlobalKey<FormState>();
  late final _name = TextEditingController(text: widget.file.name);
  String? _problem;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    // Typing replaces the name and keeps the ".pdf" at the end
    final dot = widget.file.name.lastIndexOf('.');
    _name.selection = TextSelection(
      baseOffset: 0,
      extentOffset: dot > 0 ? dot : widget.file.name.length,
    );
  }

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_isSaving || !_form.currentState!.validate()) return;
    final name = _name.text.trim();
    if (name == widget.file.name) return Navigator.pop(context);
    setState(() {
      _isSaving = true;
      _problem = null;
    });
    // Still works if the dialog is closed before the server answers
    final container = ProviderScope.containerOf(context);
    try {
      await ref
          .read(apiClientProvider)
          .patch<void>('/files/${widget.file.id}/rename', data: {'name': name});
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
    return AlertDialog(
      title: const Text('Rename'),
      content: Form(
        key: _form,
        child: TextFormField(
          controller: _name,
          autofocus: true,
          autocorrect: false,
          validator: checkItemName,
          textInputAction: TextInputAction.done,
          onFieldSubmitted: (_) => _save(),
          decoration: InputDecoration(errorText: _problem, errorMaxLines: 2),
        ),
      ),
      actions: [
        Row(
          spacing: 10,
          children: [
            Expanded(
              child: AppButton(
                label: 'Cancel',
                kind: AppButtonKind.secondary,
                onPressed: () => Navigator.pop(context),
              ),
            ),
            Expanded(
              child: AppButton(
                label: 'Save',
                isLoading: _isSaving,
                onPressed: _save,
              ),
            ),
          ],
        ),
      ],
    );
  }
}
