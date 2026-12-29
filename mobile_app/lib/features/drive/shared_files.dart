import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/format.dart';
import '../../widgets/app_button.dart';
import '../../widgets/overlays.dart';
import 'picked_file.dart';
import 'uploads.dart';

const _channel = MethodChannel('cloudshare/shared');

// Asks first, then queues files that another app shared, into My Drive
class SharedFilesListener extends ConsumerStatefulWidget {
  const SharedFilesListener({super.key, required this.child});

  final Widget child;

  @override
  ConsumerState<SharedFilesListener> createState() =>
      _SharedFilesListenerState();
}

class _SharedFilesListenerState extends ConsumerState<SharedFilesListener> {
  @override
  void initState() {
    super.initState();
    // Told when something is shared while the app is open
    _channel.setMethodCallHandler((_) => _take());
    // What was shared to open the app, or before logging in
    WidgetsBinding.instance.addPostFrameCallback((_) => _take());
  }

  @override
  void dispose() {
    _channel.setMethodCallHandler(null);
    super.dispose();
  }

  Future<void> _take() async {
    final Map<Object?, Object?>? shared;
    try {
      shared = await _channel.invokeMapMethod<Object?, Object?>('take');
    } on MissingPluginException {
      // Only Android has this
      return;
    }
    if (shared == null || !mounted) return;

    final files = <PickedFile>[
      for (final file in shared['files']! as List)
        if (file case {
          'name': final String name,
          'path': final String path,
          'size': final int size,
        })
          (name: name, path: path, size: size),
    ];
    if (files.isEmpty) {
      showMessage(context, "Couldn't read what was shared. Share files only");
      return;
    }
    await _ask(files);
  }

  Future<void> _ask(List<PickedFile> files) async {
    final uploads = ref.read(uploadsProvider.notifier);
    await showAppSheet<void>(
      context,
      title: files.length == 1
          ? 'Upload 1 file'
          : 'Upload ${files.length} files',
      children: [
        for (final file in files)
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(
              file.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            subtitle: Text(formatSize(file.size)),
          ),
        const SizedBox(height: 8),
        Builder(
          builder: (context) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 8,
            children: [
              AppButton(
                label: 'Upload to My Drive',
                onPressed: () {
                  Navigator.pop(context);
                  uploads.add(files);
                },
              ),
              AppButton(
                label: 'Cancel',
                kind: AppButtonKind.secondary,
                onPressed: () => Navigator.pop(context),
              ),
            ],
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
