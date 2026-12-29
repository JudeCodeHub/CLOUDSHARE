import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/format.dart';
import '../../widgets/app_button.dart';
import '../../widgets/fade_in.dart';
import 'plan_usage.dart';

// The plan and what counts towards it, with nothing to buy, as the store asks
class PlanCard extends ConsumerWidget {
  const PlanCard({super.key, required this.plan});

  final String plan;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final usage = ref.watch(planUsageProvider);
    final name = '${plan[0].toUpperCase()}${plan.substring(1)} plan';

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(child: Text(name, style: theme.textTheme.titleMedium)),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 9,
                    vertical: 3,
                  ),
                  decoration: ShapeDecoration(
                    color: theme.colorScheme.primaryContainer,
                    shape: const StadiumBorder(),
                  ),
                  child: Text(
                    'CURRENT',
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: theme.colorScheme.onPrimaryContainer,
                    ),
                  ),
                ),
              ],
            ),
            ...switch (usage) {
              _ when usage.value != null => _details(context, usage.value!),
              AsyncError(:final error) => [
                const SizedBox(height: 12),
                Text('$error', style: theme.textTheme.bodySmall),
                const SizedBox(height: 10),
                AppButton(
                  label: 'Try again',
                  kind: AppButtonKind.secondary,
                  onPressed: () => ref.invalidate(planUsageProvider),
                ),
              ],
              _ => const [
                SizedBox(height: 12),
                LinearProgressIndicator(semanticsLabel: 'Loading your plan'),
              ],
            },
          ],
        ),
      ),
    );
  }

  List<Widget> _details(BuildContext context, PlanUsage usage) {
    final style = Theme.of(context).textTheme.bodySmall;

    return [
      if (usage.aiRequestLimit case final limit?)
        _meter(context, 'AI questions today', usage.aiRequestsToday, limit),
      _meter(
        context,
        'File requests',
        usage.openFileRequests,
        usage.fileRequestLimit,
      ),
      const SizedBox(height: 14),
      Text(
        'Largest file you can upload: '
        '${formatSize(usage.fileSizeMb * 1024 * 1024)}',
        style: style,
      ),
    ];
  }

  Widget _meter(BuildContext context, String label, int used, int? limit) {
    final style = Theme.of(context).textTheme.bodySmall;

    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 6,
        children: [
          Row(
            children: [
              Expanded(child: Text(label)),
              Text('$used of ${limit ?? 'unlimited'}', style: style),
            ],
          ),
          if (limit != null)
            ExcludeSemantics(
              child: GrowIn(
                builder: (context, amount) => LinearProgressIndicator(
                  value: limit == 0 ? 0 : amount * min(used / limit, 1),
                  minHeight: 6,
                  borderRadius: BorderRadius.circular(3),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
