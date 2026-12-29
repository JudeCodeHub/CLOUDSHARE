import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/format.dart';
import '../../widgets/state_views.dart';
import 'preview_file.dart';

// Only the start of a bigger file is shown, to stay fast
const maxTextBytes = 512 * 1024;

// A very long line is cut into pieces, as it is slow to lay out whole
const _maxLineLength = 1000;

typedef TextPart = ({List<String> lines, bool isCut});

bool isTextFile(String mimeType) =>
    mimeType.startsWith('text/') ||
    const {
      'application/json',
      'application/xml',
      'application/javascript',
      'application/x-sh',
      'application/x-yaml',
      'application/yaml',
    }.contains(mimeType);

Future<TextPart> readTextPart(String path) async {
  final file = File(path);
  final bytes = [
    await for (final part in file.openRead(0, maxTextBytes)) ...part,
  ];
  // A character cut in half at the end must not stop the rest
  final text = utf8.decode(bytes, allowMalformed: true);
  final lines = [
    for (final line in const LineSplitter().convert(text))
      if (line.length <= _maxLineLength)
        line
      else
        for (var at = 0; at < line.length; at += _maxLineLength)
          line.substring(at, min(at + _maxLineLength, line.length)),
  ];
  return (lines: lines, isCut: await file.length() > maxTextBytes);
}

final textReaderProvider = Provider<Future<TextPart> Function(String path)>(
  (ref) => readTextPart,
);

// The text of a file, which can be selected and copied
class TextPreview extends ConsumerStatefulWidget {
  const TextPreview({super.key, required this.fileId, required this.url});

  final String fileId;
  final String url;

  @override
  ConsumerState<TextPreview> createState() => _TextPreviewState();
}

class _TextPreviewState extends ConsumerState<TextPreview> {
  late Future<TextPart> _text = _load();

  Future<TextPart> _load() async {
    final read = ref.read(textReaderProvider);
    final path = await ref.read(previewDownloadProvider)(
      widget.fileId,
      widget.url,
    );
    return read(path);
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder(
      future: _text,
      builder: (context, snapshot) {
        if (snapshot.connectionState != ConnectionState.done) {
          return const LoadingView();
        }
        final text = snapshot.data;
        if (text == null) {
          return ErrorView(
            title: "Couldn't load this file",
            message: 'Check your internet, then try again.',
            onRetry: () => setState(() {
              _text = _load();
            }),
          );
        }
        return _lines(context, text);
      },
    );
  }

  Widget _lines(BuildContext context, TextPart text) {
    final theme = Theme.of(context);

    return SelectionArea(
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: text.lines.length + (text.isCut ? 1 : 0),
        itemBuilder: (context, index) => index < text.lines.length
            ? Text(
                text.lines[index],
                style: const TextStyle(fontFamily: 'monospace', fontSize: 13),
              )
            : Padding(
                padding: const EdgeInsets.only(top: 16),
                child: Text(
                  'Only the first ${formatSize(maxTextBytes)} is shown.',
                  textAlign: TextAlign.center,
                  style: theme.textTheme.bodySmall,
                ),
              ),
      ),
    );
  }
}
