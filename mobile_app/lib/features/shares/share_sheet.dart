import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../core/config.dart';
import '../../core/format.dart';
import '../../widgets/app_button.dart';
import '../../widgets/overlays.dart';
import '../../widgets/state_views.dart';
import 'send_link.dart';
import 'share.dart';
import 'shares.dart';

// Makes a link for one file or folder, or changes the one it has
Future<void> showShareSheet(
  BuildContext context, {
  required String resourceId,
  required String name,
  bool isFolder = false,
}) {
  return showAppSheet<void>(
    context,
    title: 'Share “$name”',
    children: [_ShareLoader(resourceId: resourceId, isFolder: isFolder)],
  );
}

// Finds out first whether the item already has a link
class _ShareLoader extends ConsumerWidget {
  const _ShareLoader({required this.resourceId, required this.isFolder});

  final String resourceId;
  final bool isFolder;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final shares = ref.watch(sharesProvider);

    return shares.when(
      skipError: shares.hasValue,
      loading: () =>
          const Padding(padding: EdgeInsets.all(24), child: LoadingView()),
      error: (error, _) => Column(
        spacing: 12,
        children: [
          Text('$error', textAlign: TextAlign.center),
          AppButton(
            label: 'Try again',
            onPressed: () => ref.invalidate(sharesProvider),
          ),
        ],
      ),
      data: (shares) {
        final share = shares
            .where((share) => share.resourceId == resourceId)
            .firstOrNull;
        return _ShareForm(
          // Filled in again once a link has been made
          key: ValueKey(share?.id),
          share: share,
          resourceId: resourceId,
          isFolder: isFolder,
        );
      },
    );
  }
}

class _ShareForm extends ConsumerStatefulWidget {
  const _ShareForm({
    super.key,
    required this.share,
    required this.resourceId,
    required this.isFolder,
  });

  // Null until there is a link
  final Share? share;
  final String resourceId;
  final bool isFolder;

  @override
  ConsumerState<_ShareForm> createState() => _ShareFormState();
}

class _ShareFormState extends ConsumerState<_ShareForm> {
  final _form = GlobalKey<FormState>();
  final _password = TextEditingController();
  late final _limit = TextEditingController(
    text: '${widget.share?.maxDownloads ?? 10}',
  );
  late String _permission = widget.share?.permission ?? 'download';
  late DateTime? _expiresAt = widget.share?.expiresAt;
  late bool _hasPassword = widget.share?.hasPassword ?? false;
  late bool _hasLimit = widget.share?.maxDownloads != null;
  bool _isCopied = false;
  String? _problem;
  bool _isSaving = false;

  // The server only counts downloads of a single file
  bool get _canLimit => !widget.isFolder && _permission == 'download';

  @override
  void dispose() {
    _password.dispose();
    _limit.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final current = _expiresAt?.toLocal();
    final date = await showDatePicker(
      context: context,
      initialDate: current != null && current.isAfter(now)
          ? current
          : now.add(const Duration(days: 7)),
      firstDate: now,
      lastDate: now.add(const Duration(days: 365 * 5)),
    );
    if (date == null || !mounted) return;
    // The link works until the end of that day
    setState(
      () => _expiresAt = DateTime(date.year, date.month, date.day, 23, 59, 59),
    );
  }

  Future<void> _save() async {
    if (_isSaving || !_form.currentState!.validate()) return;
    setState(() {
      _isSaving = true;
      _problem = null;
    });
    final share = widget.share;
    final password = _password.text;
    final settings = {
      'permission': _permission,
      'expires_at': _expiresAt?.toUtc().toIso8601String(),
      'max_downloads': _canLimit && _hasLimit ? int.parse(_limit.text) : null,
      // Left out, the server keeps the password the link already has
      if (!_hasPassword)
        'password': null
      else if (password.isNotEmpty)
        'password': password,
    };
    // Still works if the sheet is closed before the server answers
    final container = ProviderScope.containerOf(context);
    final screen = Navigator.of(context, rootNavigator: true).context;
    final api = ref.read(apiClientProvider);
    try {
      if (share == null) {
        await api.post<void>(
          '/shares',
          data: {
            'resource_type': widget.isFolder ? 'folder' : 'file',
            'resource_id': widget.resourceId,
            ...settings,
          },
        );
      } else {
        await api.patch<void>('/shares/${share.id}', data: settings);
      }
      container.invalidate(sharesProvider);
      if (!mounted) return;
      _password.clear();
      setState(() => _isSaving = false);
      if (share != null) {
        Navigator.pop(context);
        if (screen.mounted) showMessage(screen, 'Link updated');
      }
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
    final share = widget.share;
    final expiresAt = _expiresAt;

    return Form(
      key: _form,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 8,
        children: [
          if (share != null) ..._link(theme, share),
          Text('People with the link can', style: theme.textTheme.labelLarge),
          Wrap(
            spacing: 8,
            children: [
              for (final (value, label) in const [
                ('view', 'View only'),
                ('download', 'Download'),
              ])
                ChoiceChip(
                  label: Text(label),
                  selected: _permission == value,
                  onSelected: (_) => setState(() => _permission = value),
                ),
            ],
          ),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            secondary: const Icon(LucideIcons.clock, size: 22),
            title: const Text('Expiry date'),
            subtitle: Text(
              expiresAt == null ? 'Never expires' : formatDate(expiresAt),
            ),
            value: expiresAt != null,
            onChanged: (isOn) =>
                isOn ? _pickDate() : setState(() => _expiresAt = null),
          ),
          if (expiresAt != null)
            TextButton(onPressed: _pickDate, child: const Text('Change date')),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            secondary: const Icon(LucideIcons.lock, size: 22),
            title: const Text('Password'),
            subtitle: Text(_hasPassword ? 'On' : 'Off'),
            value: _hasPassword,
            onChanged: (isOn) => setState(() => _hasPassword = isOn),
          ),
          if (_hasPassword)
            TextFormField(
              controller: _password,
              obscureText: true,
              autocorrect: false,
              decoration: InputDecoration(
                hintText: share?.hasPassword == true
                    ? 'Leave empty to keep it'
                    : 'At least 4 characters',
              ),
              validator: (value) {
                final text = value ?? '';
                if (text.isEmpty && share?.hasPassword == true) return null;
                return text.length < 4 ? 'At least 4 characters' : null;
              },
            ),
          if (_canLimit) ...[
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              secondary: const Icon(LucideIcons.download, size: 22),
              title: const Text('Download limit'),
              subtitle: Text(_hasLimit ? 'On' : 'No limit'),
              value: _hasLimit,
              onChanged: (isOn) => setState(() => _hasLimit = isOn),
            ),
            if (_hasLimit)
              TextFormField(
                controller: _limit,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(hintText: 'Downloads'),
                validator: (value) {
                  final number = int.tryParse(value ?? '');
                  return number == null || number < 1 || number > 1000
                      ? 'Enter a number from 1 to 1000'
                      : null;
                },
              ),
          ],
          if (_problem case final problem?)
            Text(
              problem,
              textAlign: TextAlign.center,
              style: TextStyle(color: theme.colorScheme.error),
            ),
          AppButton(
            label: share == null ? 'Create link' : 'Save changes',
            icon: share == null ? LucideIcons.link : LucideIcons.check,
            isLoading: _isSaving,
            onPressed: _save,
          ),
        ],
      ),
    );
  }

  // The link itself, to copy or send
  List<Widget> _link(ThemeData theme, Share share) {
    final link = AppConfig.shareLink(share.token);

    return [
      SelectableText(link, style: theme.textTheme.bodySmall),
      Row(
        spacing: 10,
        children: [
          Expanded(
            child: AppButton(
              label: _isCopied ? 'Copied' : 'Copy link',
              kind: AppButtonKind.soft,
              icon: _isCopied ? LucideIcons.check : LucideIcons.copy,
              onPressed: () async {
                await Clipboard.setData(ClipboardData(text: link));
                if (mounted) setState(() => _isCopied = true);
              },
            ),
          ),
          Expanded(
            child: AppButton(
              label: 'Send',
              kind: AppButtonKind.soft,
              icon: LucideIcons.send,
              onPressed: () => ref.read(sendTextProvider)(link),
            ),
          ),
        ],
      ),
      const Divider(height: 16),
    ];
  }
}
