import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import '../../widgets/user_avatar.dart';
import '../auth/current_user.dart';

// At the top of My Drive: opens search, with the account beside it
class HomeSearchBar extends ConsumerWidget {
  const HomeSearchBar({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colors = Theme.of(context).colorScheme;
    final user = ref.watch(currentUserProvider).value;
    return Row(
      spacing: 10,
      children: [
        Expanded(
          child: Material(
            color: colors.surfaceContainerHighest,
            shape: const StadiumBorder(),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              onTap: () => context.push(Routes.search),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 13,
                ),
                child: Row(
                  spacing: 10,
                  children: [
                    Icon(
                      LucideIcons.search,
                      size: 19,
                      color: colors.onSurfaceVariant,
                    ),
                    Flexible(
                      child: Text(
                        'Search your files',
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodyMedium
                            ?.copyWith(color: colors.onSurfaceVariant),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        IconButton(
          tooltip: 'Account',
          onPressed: () => context.go(Routes.settings),
          icon: UserAvatar(user: user, radius: 18),
        ),
      ],
    );
  }
}
