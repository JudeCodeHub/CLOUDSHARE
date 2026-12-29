import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../core/format.dart';
import '../../widgets/app_button.dart';
import '../../widgets/fade_in.dart';
import '../../widgets/overlays.dart';
import '../../widgets/state_views.dart';
import 'devices.dart';

class DevicesScreen extends ConsumerStatefulWidget {
  const DevicesScreen({super.key});

  @override
  ConsumerState<DevicesScreen> createState() => _DevicesScreenState();
}

class _DevicesScreenState extends ConsumerState<DevicesScreen> {
  bool _isBusy = false;

  Future<void> _logOutOthers() async {
    final confirmed = await confirmAction(
      context,
      title: 'Log out all other devices?',
      message:
          'You stay logged in here. Everywhere else you have to log in again.',
      actionLabel: 'Log out',
      isDangerous: true,
    );
    if (confirmed && mounted) {
      await _end('/auth/sessions', 'Other devices were logged out');
    }
  }

  // Ends one login or all others, then loads the list again
  Future<void> _end(String path, String done) async {
    setState(() => _isBusy = true);
    var message = done;
    try {
      await ref.read(apiClientProvider).delete<void>(path);
    } on DioException catch (error) {
      message = ApiError.from(error).message;
    }
    if (!mounted) return;
    ref.invalidate(devicesProvider);
    setState(() => _isBusy = false);
    showMessage(context, message);
  }

  Future<void> _reload() async {
    ref.invalidate(devicesProvider);
    // A failure shows on the screen
    await ref.read(devicesProvider.future).then((_) {}, onError: (_) {});
  }

  @override
  Widget build(BuildContext context) {
    final devices = ref.watch(devicesProvider);
    final list = devices.value;

    return Scaffold(
      appBar: AppBar(title: const Text('Devices')),
      body: switch (devices) {
        _ when list != null => FadeIn(
          child: RefreshIndicator(
            onRefresh: _reload,
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [for (final device in list) _device(device)],
            ),
          ),
        ),
        AsyncError(:final error) => ErrorView.of(error, onRetry: _reload),
        _ => const LoadingView(),
      },
      bottomNavigationBar: list == null || list.length < 2
          ? null
          : SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: AppButton(
                  label: 'Log out all other devices',
                  kind: AppButtonKind.secondary,
                  isLoading: _isBusy,
                  onPressed: _logOutOthers,
                ),
              ),
            ),
    );
  }

  Widget _device(Device device) {
    final theme = Theme.of(context);

    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Icon(
        device.isMobile ? LucideIcons.smartphone : LucideIcons.laptop,
      ),
      title: Text(device.name, style: theme.textTheme.titleMedium),
      subtitle: Text(
        device.isCurrent
            ? 'This device'
            : 'Logged in ${formatDateTime(device.loggedInAt)}',
      ),
      trailing: device.isCurrent
          ? Icon(LucideIcons.circleCheck, color: theme.colorScheme.primary)
          : TextButton(
              style: TextButton.styleFrom(
                foregroundColor: theme.colorScheme.error,
              ),
              onPressed: _isBusy
                  ? null
                  : () => _end(
                      '/auth/sessions/${device.id}',
                      'Device logged out',
                    ),
              child: const Text('Log out'),
            ),
    );
  }
}
