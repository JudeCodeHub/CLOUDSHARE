import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import '../../core/format.dart';
import '../../widgets/fade_in.dart';
import '../../widgets/state_views.dart';
import '../drive/drive_file.dart';
import '../drive/drive_folder.dart';
import '../drive/file_row.dart';
import '../drive/folder_look.dart';
import '../drive/item_actions.dart';
import '../drive/preview_screen.dart';
import 'search_results.dart';

enum _Show { all, folders, files }

class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key});

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  final _field = TextEditingController();
  Timer? _wait;
  // What was last searched for
  String _text = '';
  _Show _show = _Show.all;

  @override
  void dispose() {
    _wait?.cancel();
    _field.dispose();
    super.dispose();
  }

  // Waits for a pause, so not every letter asks the server
  void _typed(String value) {
    _wait?.cancel();
    _wait = Timer(const Duration(milliseconds: 300), () {
      setState(() => _text = value.trim());
    });
  }

  void _clear() {
    _wait?.cancel();
    _field.clear();
    setState(() => _text = '');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        title: Padding(
          padding: const EdgeInsets.only(right: 16),
          child: TextField(
            controller: _field,
            autofocus: true,
            textInputAction: TextInputAction.search,
            onChanged: _typed,
            style: Theme.of(context).textTheme.bodyLarge,
            decoration: InputDecoration(
              hintText: 'Search your files',
              isDense: true,
              prefixIcon: const Icon(LucideIcons.search, size: 19),
              suffixIcon: IconButton(
                tooltip: 'Clear',
                icon: const Icon(LucideIcons.x, size: 18),
                onPressed: _clear,
              ),
            ),
          ),
        ),
      ),
      body: _text.isEmpty
          ? const EmptyView(
              icon: LucideIcons.search,
              title: 'Search your files',
              message: 'Type a file or folder name.',
            )
          : _results(),
    );
  }

  Widget _results() {
    final results = ref.watch(searchProvider(_text));

    return results.when(
      skipError: results.hasValue,
      loading: () => const LoadingView(),
      error: (error, _) => ErrorView.of(
        error,
        onRetry: () => ref.invalidate(searchProvider(_text)),
      ),
      data: (results) => FadeIn(child: _list(results)),
    );
  }

  Widget _list(SearchResults results) {
    final theme = Theme.of(context);
    final folders = _show == _Show.files
        ? const <DriveFolder>[]
        : results.folders;
    final files = _show == _Show.folders ? const <DriveFile>[] : results.files;
    final count = folders.length + files.length;

    final header = [
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Wrap(
          spacing: 8,
          children: [
            for (final (show, label) in const [
              (_Show.all, 'All'),
              (_Show.folders, 'Folders'),
              (_Show.files, 'Files'),
            ])
              ChoiceChip(
                label: Text(label),
                selected: _show == show,
                onSelected: (_) => setState(() => _show = show),
              ),
          ],
        ),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
        child: Text(switch (count) {
          0 => 'Nothing found',
          1 => '1 result',
          _ => '$count results',
        }, style: theme.textTheme.bodySmall),
      ),
    ];

    // Only the rows on screen are built, however many were found
    return ListView.builder(
      padding: const EdgeInsets.only(bottom: 24),
      itemCount: header.length + count,
      itemBuilder: (context, index) {
        if (index < header.length) return header[index];
        final at = index - header.length;
        if (at < folders.length) return _folder(folders[at]);
        final file = files[at - folders.length];
        return FileRow(
          file: file,
          detail:
              '${formatSize(file.size)} · '
              '${results.folderNames[file.folderId] ?? 'My Drive'}',
          onTap: () => openPreview(context, file, among: results.files),
          onMore: () => showFileActions(context, file),
        );
      },
    );
  }

  Widget _folder(DriveFolder folder) {
    final count = folder.itemCount;

    return ListTile(
      contentPadding: const EdgeInsets.only(left: 16, right: 4),
      leading: SizedBox.square(
        dimension: 40,
        child: Icon(folderIcon(folder.icon), color: folderColor(folder.color)),
      ),
      title: Text(
        folder.name,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: Theme.of(context).textTheme.titleMedium,
      ),
      subtitle: Text(
        'Folder · ${count == 1 ? '1 item' : '$count items'}',
        style: Theme.of(context).textTheme.bodySmall,
      ),
      trailing: IconButton(
        tooltip: 'More for ${folder.name}',
        icon: const Icon(LucideIcons.ellipsisVertical, size: 19),
        onPressed: () => showFolderActions(context, folder),
      ),
      onTap: () {
        FocusScope.of(context).unfocus();
        context.push(Routes.folder(folder.id), extra: folder.name);
      },
    );
  }
}
