import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import '../../core/format.dart';
import '../../widgets/fade_in.dart';
import '../../widgets/state_views.dart';
import '../auth/current_user.dart';
import '../auth/user.dart';
import '../drive/file_kind.dart';
import 'plan_card.dart';
import 'plan_usage.dart';
import 'storage.dart';

const _kinds = {
  'images': ('Photos', FileKind.image),
  'videos': ('Videos', FileKind.video),
  'documents': ('Documents', FileKind.pdf),
  'other': ('Other', FileKind.archive),
};

// The space used by each kind of file, then the plan
class StorageScreen extends ConsumerStatefulWidget {
  const StorageScreen({super.key});

  @override
  ConsumerState<StorageScreen> createState() => _StorageScreenState();
}

class _StorageScreenState extends ConsumerState<StorageScreen> {
  @override
  void initState() {
    super.initState();
    // So that the total matches the parts
    Future.microtask(() {
      if (mounted) ref.read(currentUserProvider.notifier).refresh();
    });
  }

  Future<void> _reload() async {
    ref
      ..invalidate(storageProvider)
      ..invalidate(planUsageProvider);
    await Future.wait([
      ref.read(currentUserProvider.notifier).refresh(),
      // A failure shows on the screen
      ref.read(storageProvider.future).then((_) {}, onError: (_) {}),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(currentUserProvider).value;
    final storage = ref.watch(storageProvider);
    final details = storage.value;

    return Scaffold(
      appBar: AppBar(title: const Text('Storage and plan')),
      body: switch (storage) {
        _ when user != null && details != null => FadeIn(
          child: RefreshIndicator(
            onRefresh: _reload,
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.all(16),
              children: [
                _usage(user, details),
                const SizedBox(height: 12),
                PlanCard(plan: user.plan),
              ],
            ),
          ),
        ),
        AsyncError(:final error) => ErrorView.of(error, onRetry: _reload),
        _ => const LoadingView(),
      },
    );
  }

  // The total, a bar split by kind, and the size of each kind
  Widget _usage(User user, StorageDetails details) {
    final theme = Theme.of(context);

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Storage used', style: theme.textTheme.bodySmall),
            Text.rich(
              TextSpan(
                text: formatSize(user.storageUsed),
                style: theme.textTheme.headlineSmall,
                children: [
                  TextSpan(
                    text: ' of ${formatSize(user.storageLimit)}',
                    style: theme.textTheme.bodyMedium,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 10),
            _bar(details.kinds, max(user.storageLimit, user.storageUsed)),
            for (final usage in details.kinds) _row(usage),
            if (details.trashedSize > 0) ...[
              const SizedBox(height: 10),
              Text(
                '${formatSize(details.trashedSize)} of this is in the trash.',
                style: theme.textTheme.bodySmall,
              ),
              TextButton(
                onPressed: () => context.go(Routes.trash),
                child: const Text('Open trash'),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _bar(List<KindUsage> kinds, int total) {
    return ExcludeSemantics(
      child: ClipRRect(
        borderRadius: BorderRadius.circular(6),
        child: ColoredBox(
          color: Theme.of(context).colorScheme.surfaceContainerHighest,
          child: GrowIn(
            builder: (context, amount) => LayoutBuilder(
              builder: (context, constraints) => SizedBox(
                height: 10,
                width: constraints.maxWidth,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    for (final usage in kinds)
                      SizedBox(
                        width: total == 0
                            ? 0
                            : constraints.maxWidth *
                                  amount *
                                  usage.size /
                                  total,
                        child: ColoredBox(color: _kinds[usage.kind]!.$2.color),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _row(KindUsage usage) {
    final theme = Theme.of(context);
    final (label, kind) = _kinds[usage.kind]!;
    final files = usage.fileCount == 1 ? '1 file' : '${usage.fileCount} files';

    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Row(
        spacing: 10,
        children: [
          Container(
            width: 10,
            height: 10,
            decoration: BoxDecoration(
              color: kind.color,
              borderRadius: BorderRadius.circular(3),
            ),
          ),
          // The size moves below the name when large text needs the room
          Expanded(
            child: Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 10,
              children: [
                Text(label),
                Text(
                  '$files · ${formatSize(usage.size)}',
                  style: theme.textTheme.bodySmall,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
