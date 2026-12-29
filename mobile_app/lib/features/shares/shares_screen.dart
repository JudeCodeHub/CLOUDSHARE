import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../core/config.dart';
import '../../widgets/fade_in.dart';
import '../../widgets/overlays.dart';
import '../../widgets/state_views.dart';
import '../drive/file_kind.dart';
import '../drive/folder_look.dart';
import 'share.dart';
import 'share_sheet.dart';
import 'shares.dart';

// Such as "expires in 5 days" or "never expires"
String expiryText(DateTime? expiresAt, {DateTime? now}) {
  if (expiresAt == null) return 'never expires';
  final left = expiresAt.difference(now ?? DateTime.now());
  if (left.isNegative) return 'expired';
  if (left.inHours < 24) return 'expires today';
  // A part of a day counts, so a week reads as 7 days
  final days = (left.inHours / 24).ceil();
  return days == 1 ? 'expires in 1 day' : 'expires in $days days';
}

// Such as "3 downloads", or "3 of 10 downloads" when there is a limit
String downloadsText(int downloads, int? limit) {
  if (limit != null) return '$downloads of $limit downloads';
  return downloads == 1 ? '1 download' : '$downloads downloads';
}

// Every link this person has made
class SharesScreen extends ConsumerWidget {
  const SharesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final shares = ref.watch(sharesProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Shared links')),
      body: shares.when(
        skipError: shares.hasValue,
        loading: () => const LoadingView(),
        error: (error, _) =>
            ErrorView.of(error, onRetry: () => ref.invalidate(sharesProvider)),
        data: (shares) => FadeIn(
          child: RefreshIndicator(
            onRefresh: () => _refresh(context, ref),
            child: shares.isEmpty ? _empty() : _list(shares),
          ),
        ),
      ),
    );
  }

  Future<void> _refresh(BuildContext context, WidgetRef ref) async {
    try {
      ref.invalidate(sharesProvider);
      await ref.read(sharesProvider.future);
    } on ApiError catch (error) {
      if (context.mounted) showMessage(context, error.message);
    }
  }

  // Fills the screen, so that it can be pulled too
  Widget _empty() {
    return const CustomScrollView(
      physics: AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverFillRemaining(
          hasScrollBody: false,
          child: EmptyView(
            icon: LucideIcons.link,
            title: 'No shared links',
            message: 'Links you create appear here.',
          ),
        ),
      ],
    );
  }

  Widget _list(List<Share> shares) {
    return ListView.separated(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
      itemCount: shares.length,
      separatorBuilder: (context, index) => const SizedBox(height: 10),
      itemBuilder: (context, index) => ShareCard(share: shares[index]),
    );
  }
}

// One link: what it opens, who can do what, and until when
class ShareCard extends StatelessWidget {
  const ShareCard({super.key, required this.share});

  final Share share;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final views = share.views == 1 ? '1 view' : '${share.views} views';
    final detail = [
      views,
      if (share.canDownload) downloadsText(share.downloads, share.maxDownloads),
      expiryText(share.expiresAt),
      if (share.hasPassword) 'password',
    ].join(' · ');

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 10,
          children: [
            Row(
              spacing: 12,
              children: [
                _icon(),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        share.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.titleMedium,
                      ),
                      Text(detail, style: theme.textTheme.bodySmall),
                    ],
                  ),
                ),
                PopupMenuButton<void>(
                  tooltip: 'More for ${share.name}',
                  icon: const Icon(LucideIcons.ellipsisVertical, size: 19),
                  itemBuilder: (_) => [
                    PopupMenuItem(
                      onTap: () => _edit(context),
                      child: const Text('Edit link'),
                    ),
                    PopupMenuItem(
                      onTap: () => _delete(context),
                      child: Text(
                        'Delete link',
                        style: TextStyle(color: theme.colorScheme.error),
                      ),
                    ),
                  ],
                ),
              ],
            ),
            // The button moves below the label when large text needs the room
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 10,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: ShapeDecoration(
                    color: theme.colorScheme.primaryContainer,
                    shape: const StadiumBorder(),
                  ),
                  child: Text(
                    share.canDownload ? 'Can download' : 'View only',
                    style: theme.textTheme.labelMedium?.copyWith(
                      color: theme.colorScheme.onPrimaryContainer,
                    ),
                  ),
                ),
                TextButton.icon(
                  onPressed: () => _copy(context),
                  icon: const Icon(LucideIcons.copy, size: 16),
                  label: const Text('Copy link'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _copy(BuildContext context) async {
    await Clipboard.setData(
      ClipboardData(text: AppConfig.shareLink(share.token)),
    );
    if (context.mounted) showMessage(context, 'Link copied');
  }

  Future<void> _edit(BuildContext context) {
    return showShareSheet(
      context,
      resourceId: share.resourceId,
      name: share.name,
      isFolder: share.isFolder,
    );
  }

  // Asks first, because the same address can't be made again
  Future<void> _delete(BuildContext context) async {
    // The card is gone once the list reloads
    final container = ProviderScope.containerOf(context);
    final screen = Navigator.of(context, rootNavigator: true).context;
    final isSure = await confirmAction(
      context,
      title: 'Delete link?',
      message:
          'The link to "${share.name}" will stop working. '
          'The item itself is not deleted.',
      actionLabel: 'Delete',
      isDangerous: true,
    );
    if (!isSure) return;
    var message = 'Link deleted';
    try {
      await container
          .read(apiClientProvider)
          .delete<void>('/shares/${share.id}');
      container.invalidate(sharesProvider);
    } on DioException catch (error) {
      message = ApiError.from(error).message;
    }
    if (screen.mounted) showMessage(screen, message);
  }

  Widget _icon() {
    if (!share.isFolder) {
      return KindTile(FileKind.of(share.mimeType ?? ''));
    }
    final color = folderColor(share.color ?? 'green');

    return Container(
      width: 40,
      height: 40,
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Icon(folderIcon(share.icon ?? 'Folder'), size: 21, color: color),
    );
  }
}
