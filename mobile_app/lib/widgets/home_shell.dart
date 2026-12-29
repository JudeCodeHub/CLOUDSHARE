import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../app/router.dart';
import '../features/drive/add_menu.dart';
import '../features/drive/selection.dart';
import '../features/drive/shared_files.dart';
import '../features/drive/upload_card.dart';

// The bottom bar around the four tabs, and the add button on Drive
class HomeShell extends ConsumerWidget {
  const HomeShell({super.key, required this.shell});

  final StatefulNavigationShell shell;

  static const _tabs = [
    (LucideIcons.hardDrive, 'Drive'),
    (LucideIcons.link, 'Shared'),
    (LucideIcons.trash2, 'Trash'),
    (LucideIcons.settings, 'Settings'),
  ];

  void _openTab(int index) {
    // Tapping the current tab goes back to its first screen
    shell.goBranch(index, initialLocation: index == shell.currentIndex);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDrive = shell.currentIndex == 0;
    final selection = ref.watch(selectionProvider);
    // The screen then shows its own bar in place of the tabs
    final isSelecting =
        isDrive &&
        selection != null &&
        selection.folderId == GoRouter.of(context).state.pathParameters['id'];

    // Back on another tab's first screen goes to Drive, not out of the app
    final isSearch = GoRouter.of(context).state.uri.path == Routes.search;

    return PopScope(
      canPop: shell.currentIndex == 0,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) shell.goBranch(0);
      },
      child: Scaffold(
        body: Stack(
          children: [
            SharedFilesListener(child: shell),
            Positioned(
              left: 16,
              // Leaves room for the + button
              right: isDrive ? 88 : 16,
              bottom: 16,
              child: const UploadCard(),
            ),
          ],
        ),
        floatingActionButton: isDrive && !isSelecting && !isSearch
            ? FloatingActionButton(
                tooltip: 'Add',
                onPressed: () => showAddMenu(
                  context,
                  // The folder that is open, if any
                  parentId: GoRouter.of(context).state.pathParameters['id'],
                ),
                child: const Icon(LucideIcons.plus, size: 28),
              )
            : null,
        bottomNavigationBar: isSelecting
            ? null
            : DecoratedBox(
                position: DecorationPosition.foreground,
                decoration: BoxDecoration(
                  border: Border(
                    top: BorderSide(color: Theme.of(context).dividerColor),
                  ),
                ),
                child: NavigationBar(
                  selectedIndex: shell.currentIndex,
                  onDestinationSelected: _openTab,
                  destinations: [
                    for (final (icon, label) in _tabs)
                      NavigationDestination(icon: Icon(icon), label: label),
                  ],
                ),
              ),
      ),
    );
  }
}
