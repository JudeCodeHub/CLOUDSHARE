import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import '../../core/format.dart';
import '../../widgets/app_button.dart';
import '../../widgets/user_avatar.dart';
import '../auth/current_user.dart';
import '../auth/user.dart';
import 'devices.dart';
import 'theme_choice.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  bool _isLoggingOut = false;

  Future<void> _logOut() async {
    setState(() => _isLoggingOut = true);
    // The router then opens Welcome
    await ref.read(currentUserProvider.notifier).logOut();
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(currentUserProvider).value;

    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (user != null) _account(user),
          const _Heading('Appearance'),
          _themes(),
          const _Heading('Account'),
          _row(
            LucideIcons.user,
            'Profile and password',
            onTap: () => context.push(Routes.profile),
          ),
          _row(
            LucideIcons.smartphone,
            'Devices',
            value: ref.watch(devicesProvider).value?.length.toString(),
            onTap: () {
              // Someone may have logged in or out since
              ref.invalidate(devicesProvider);
              context.push(Routes.devices);
            },
          ),
          _row(
            LucideIcons.chartPie,
            'Storage and plan',
            value: user == null
                ? null
                : '${formatSize(user.storageUsed)} of '
                      '${formatSize(user.storageLimit)}',
            onTap: () => context.push(Routes.storage),
          ),
          _row(
            LucideIcons.userX,
            'Delete account',
            isDanger: true,
            onTap: () => context.push(Routes.deleteAccount),
          ),
          const SizedBox(height: 16),
          AppButton(
            label: 'Log out',
            kind: AppButtonKind.secondary,
            icon: LucideIcons.logOut,
            onPressed: _logOut,
            isLoading: _isLoggingOut,
          ),
        ],
      ),
    );
  }

  // Picture, name, email and plan
  Widget _account(User user) {
    final theme = Theme.of(context);

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          spacing: 14,
          children: [
            UserAvatar(user: user, radius: 28),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    user.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.titleMedium,
                  ),
                  Text(
                    user.email,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.bodySmall,
                  ),
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
              decoration: ShapeDecoration(
                color: theme.colorScheme.primaryContainer,
                shape: const StadiumBorder(),
              ),
              child: Text(
                user.plan.toUpperCase(),
                style: theme.textTheme.labelSmall?.copyWith(
                  color: theme.colorScheme.onPrimaryContainer,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _themes() {
    final chosen = ref.watch(themeChoiceProvider);

    return Wrap(
      spacing: 8,
      children: [
        for (final (mode, label) in const [
          (ThemeMode.light, 'Light'),
          (ThemeMode.dark, 'Dark'),
          (ThemeMode.system, 'System'),
        ])
          ChoiceChip(
            label: Text(label),
            selected: chosen == mode,
            onSelected: (_) =>
                ref.read(themeChoiceProvider.notifier).choose(mode),
          ),
      ],
    );
  }

  // A line that opens one part of the account
  Widget _row(
    IconData icon,
    String label, {
    String? value,
    bool isDanger = false,
    required VoidCallback onTap,
  }) {
    final theme = Theme.of(context);
    final color = isDanger
        ? theme.colorScheme.error
        : theme.colorScheme.onSurface;

    // With large text the value goes below, so the name keeps its width
    final isLarge = MediaQuery.textScalerOf(context).scale(10) > 13;
    final detail = value == null
        ? null
        : Text(value, style: theme.textTheme.bodySmall);

    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Icon(icon, size: 21, color: color),
      title: Text(
        label,
        style: theme.textTheme.titleMedium?.copyWith(color: color),
      ),
      subtitle: isLarge ? detail : null,
      trailing: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 8,
        children: [
          if (!isLarge) ?detail,
          const Icon(LucideIcons.chevronRight, size: 18),
        ],
      ),
      onTap: onTap,
    );
  }
}

class _Heading extends StatelessWidget {
  const _Heading(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(0, 20, 0, 8),
      child: Text(text, style: Theme.of(context).textTheme.titleMedium),
    );
  }
}
