import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/drive/download.dart';
import 'package:cloudshare/features/drive/drive_screen.dart';
import 'package:cloudshare/features/drive/drive_skeleton.dart';
import 'package:cloudshare/features/drive/file_row.dart';
import 'package:cloudshare/features/drive/file_tile.dart';
import 'package:cloudshare/features/drive/folder_card.dart';
import 'package:cloudshare/features/drive/sort_order.dart';
import 'package:cloudshare/features/drive/view_choice.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

class _FakeServer implements HttpClientAdapter {
  bool isBroken = false;
  bool isEmpty = false;
  String type = 'application/pdf';
  bool isOffline = false;
  // The folder was deleted somewhere else
  bool isGone = false;
  // How many files there are; above one they are numbered
  int fileCount = 1;
  final asked = <String>[];
  final renamed = <Object?>[];
  final moved = <Object?>[];
  final trashed = <String>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    asked.add('${options.path}?${options.uri.query}');
    if (isOffline) {
      throw DioException.connectionError(
        requestOptions: options,
        reason: 'no network',
      );
    }
    if (isGone && options.path == '/folders/f1') {
      return ResponseBody.fromString(
        jsonEncode({'error': 'Folder not found'}),
        404,
        headers: {
          Headers.contentTypeHeader: [Headers.jsonContentType],
        },
      );
    }
    if (options.method == 'PATCH') {
      renamed.add(options.data);
      return ResponseBody.fromString('{}', 200);
    }
    if (options.path == '/items/move') {
      moved.add(options.data);
      return ResponseBody.fromString('{}', 200);
    }
    if (options.path == '/items/trash' || options.path == '/items/restore') {
      trashed.add('${options.path} ${jsonEncode(options.data)}');
      return ResponseBody.fromString('{}', 200);
    }
    final folder = {
      'id': 'f1',
      'name': 'University',
      'icon': 'Folder',
      'color': 'blue',
      'created_at': '2026-12-01T10:00:00.000Z',
    };
    final offset = int.parse(options.uri.queryParameters['offset'] ?? '0');
    final file = {
      'id': 'a1',
      'name': 'notes.pdf',
      'mime_type': type,
      'size': 10,
      'created_at': '2026-12-01T10:00:00.000Z',
    };
    if (options.path == '/files/a1/preview') {
      return ResponseBody.fromString(
        jsonEncode({'preview_url': 'p', 'download_url': 'd'}),
        200,
        headers: {
          Headers.contentTypeHeader: [Headers.jsonContentType],
        },
      );
    }
    // The path of the folder two levels down
    if (options.path == '/folders/f1') {
      return ResponseBody.fromString(
        jsonEncode({
          'folder': {'id': 'f1', 'name': 'University'},
          'breadcrumbs': [
            {'id': 'f0', 'name': 'Study'},
          ],
        }),
        200,
        headers: {
          Headers.contentTypeHeader: [Headers.jsonContentType],
        },
      );
    }
    return ResponseBody.fromString(
      jsonEncode(
        isBroken
            ? {'error': 'Something went wrong'}
            : {
                'folders': [if (!isEmpty) folder],
                'files': [
                  if (!isEmpty && fileCount == 1) file,
                  if (fileCount > 1)
                    for (var i = offset; i < fileCount && i < offset + 50; i++)
                      {...file, 'id': 'a$i', 'name': 'file $i'},
                ],
              },
      ),
      isBroken ? 500 : 200,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

Future<void> _open(WidgetTester tester, _FakeServer server) async {
  final api = createApiClient(CookieJar())..httpClientAdapter = server;
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        apiClientProvider.overrideWithValue(api),
        currentUserProvider.overrideWithBuild((ref, _) => null),
      ],
      child: MaterialApp(theme: lightTheme(), home: const DriveScreen()),
    ),
  );
  await tester.pumpAndSettle();
}

// An app bar with this title; the path below it can repeat the name
Finder titled(String title) => find.byWidgetPredicate(
  (widget) =>
      widget is AppBar &&
      widget.title is Text &&
      (widget.title! as Text).data == title,
);

void main() {
  testWidgets('shows the folders and files of My Drive', (tester) async {
    final server = _FakeServer();
    await _open(tester, server);

    expect(find.text('University'), findsOneWidget);
    expect(find.text('notes.pdf'), findsOneWidget);
    expect(server.asked, [
      '/folders?parent_id=null&sort=date_desc',
      '/files?folder_id=null&sort=date_desc&limit=50&offset=0',
    ]);
  });

  testWidgets('shows grey shapes while loading', (tester) async {
    final api = createApiClient(CookieJar())..httpClientAdapter = _FakeServer();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(api),
          currentUserProvider.overrideWithBuild((ref, _) => null),
        ],
        child: MaterialApp(theme: lightTheme(), home: const DriveScreen()),
      ),
    );
    expect(find.byType(DriveSkeleton), findsOneWidget);
    expect(find.bySemanticsLabel('Loading'), findsOneWidget);

    await tester.pumpAndSettle();
    expect(find.byType(DriveSkeleton), findsNothing);
  });

  testWidgets('says when the drive is empty', (tester) async {
    await _open(tester, _FakeServer()..isEmpty = true);

    expect(find.text('Your drive is empty'), findsOneWidget);
  });

  testWidgets('can try again after a problem', (tester) async {
    final server = _FakeServer()..isBroken = true;
    await _open(tester, server);
    expect(find.text('Something went wrong'), findsWidgets);

    server.isBroken = false;
    await tester.tap(find.text('Try again'));
    await tester.pumpAndSettle();
    expect(find.text('notes.pdf'), findsOneWidget);
  });

  testWidgets('opens a file, then says when it cannot be reached', (
    tester,
  ) async {
    final server = _FakeServer()..type = 'application/zip';
    await _open(tester, server);

    await tester.tap(find.text('notes.pdf'));
    await tester.pumpAndSettle();
    expect(titled('notes.pdf'), findsOneWidget);
    expect(find.text('No preview for this file'), findsOneWidget);
    expect(find.text('PDF · 10 B'), findsOneWidget);

    await tester.pageBack();
    await tester.pumpAndSettle();
    server.isOffline = true;
    await tester.tap(find.text('notes.pdf'));
    await tester.pumpAndSettle();
    expect(find.text('No connection'), findsOneWidget);
  });

  testWidgets('offers actions for a file and a folder', (tester) async {
    await _open(tester, _FakeServer());

    await tester.tap(find.byTooltip('More for notes.pdf'));
    await tester.pumpAndSettle();
    expect(find.text('Download'), findsOneWidget);
    await tester.tap(find.text('Details'));
    await tester.pumpAndSettle();
    await tester.tapAt(const Offset(10, 10));
    await tester.pumpAndSettle();

    await tester.tap(find.byTooltip('More for University'));
    await tester.pumpAndSettle();
    expect(find.text('Move to Trash'), findsOneWidget);
    expect(find.text('Download'), findsOneWidget);

    await tester.tap(find.text('Details'));
    await tester.pumpAndSettle();
    expect(find.text('Contains'), findsOneWidget);
    expect(find.text('My Drive'), findsWidgets);
  });

  testWidgets('renames a file, keeping its ending selected out', (
    tester,
  ) async {
    final server = _FakeServer();
    await _open(tester, server);
    await tester.tap(find.byTooltip('More for notes.pdf'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Rename'));
    await tester.pumpAndSettle();

    final field = tester.widget<EditableText>(find.byType(EditableText));
    expect(
      field.controller.selection.textInside(field.controller.text),
      'notes',
    );

    await tester.enterText(find.byType(TextFormField), '  ');
    await tester.tap(find.text('Save'));
    await tester.pump();
    expect(find.text('Name is required'), findsOneWidget);

    await tester.enterText(find.byType(TextFormField), 'plans.pdf');
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(server.renamed, [
      {'name': 'plans.pdf'},
    ]);
    expect(find.byType(AlertDialog), findsNothing);
  });

  testWidgets('edits a folder, starting from how it looks', (tester) async {
    final server = _FakeServer();
    await _open(tester, server);
    await tester.tap(find.byTooltip('More for University'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Rename'));
    await tester.pumpAndSettle();

    expect(find.text('Edit folder'), findsOneWidget);
    final field = tester.widget<EditableText>(find.byType(EditableText).first);
    expect(field.controller.text, 'University');

    await tester.enterText(find.byType(TextFormField).first, 'College');
    await tester.ensureVisible(find.text('Save'));
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(server.renamed, [
      {'name': 'College', 'icon': 'Folder', 'color': 'blue'},
    ]);
    expect(find.text('Edit folder'), findsNothing);
  });

  testWidgets('moves a file into a picked folder', (tester) async {
    final server = _FakeServer();
    await _open(tester, server);
    await tester.tap(find.byTooltip('More for notes.pdf'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Move'));
    await tester.pumpAndSettle();

    // It is already in My Drive, so it can't be moved here
    Finder button() => find.widgetWithText(FilledButton, 'Move here');
    expect(titled('Move notes.pdf'), findsOneWidget);
    expect(tester.widget<FilledButton>(button()).onPressed, isNull);

    await tester.tap(find.text('University'));
    await tester.pumpAndSettle();
    expect(tester.widget<FilledButton>(button()).onPressed, isNotNull);

    // Back goes up to where it started, not out of the picker
    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    expect(titled('Move notes.pdf'), findsOneWidget);
    expect(tester.widget<FilledButton>(button()).onPressed, isNull);

    await tester.tap(find.text('University'));
    await tester.pumpAndSettle();
    await tester.tap(button());
    await tester.pumpAndSettle();
    expect(find.text('Moved'), findsOneWidget);
    expect(server.moved, [
      {
        'items': {
          'folder_ids': <String>[],
          'file_ids': ['a1'],
        },
        'target_folder': 'f1',
      },
    ]);
  });

  testWidgets('moves a file to Trash, then undoes it', (tester) async {
    final server = _FakeServer();
    await _open(tester, server);
    await tester.tap(find.byTooltip('More for notes.pdf'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Move to Trash'));
    await tester.pumpAndSettle();
    expect(find.text('Moved to Trash'), findsOneWidget);

    await tester.tap(find.text('Undo'));
    await tester.pumpAndSettle();
    expect(find.text('Restored'), findsOneWidget);
    const items = '{"folder_ids":[],"file_ids":["a1"]}';
    expect(server.trashed, ['/items/trash $items', '/items/restore $items']);
  });

  testWidgets('selects many after a long press', (tester) async {
    await _open(tester, _FakeServer());

    await tester.longPress(find.text('notes.pdf'));
    await tester.pumpAndSettle();
    expect(find.text('1 selected'), findsOneWidget);
    expect(find.byTooltip('More for notes.pdf'), findsNothing);

    // A tap now ticks instead of opening
    await tester.tap(find.text('University'));
    await tester.pumpAndSettle();
    expect(find.text('2 selected'), findsOneWidget);
    await tester.tap(find.text('University'));
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Select all'));
    await tester.pumpAndSettle();
    expect(find.text('2 selected'), findsOneWidget);

    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    expect(find.text('Search your files'), findsOneWidget);
    expect(find.byTooltip('More for notes.pdf'), findsOneWidget);
  });

  testWidgets('moves and trashes the selected items', (tester) async {
    final server = _FakeServer();
    await _open(tester, server);

    Future<void> selectBoth() async {
      await tester.longPress(find.text('notes.pdf'));
      await tester.pumpAndSettle();
      await tester.tap(find.byTooltip('Select all'));
      await tester.pumpAndSettle();
    }

    await selectBoth();
    await tester.tap(find.text('Trash'));
    await tester.pumpAndSettle();
    expect(find.text('2 selected'), findsNothing);
    expect(find.text('Moved to Trash'), findsOneWidget);
    expect(server.trashed, [
      '/items/trash {"folder_ids":["f1"],"file_ids":["a1"]}',
    ]);

    // A selected folder is not offered as a place to move to
    await selectBoth();
    await tester.tap(find.text('Move'));
    await tester.pumpAndSettle();
    expect(titled('Move 2 items'), findsOneWidget);
    expect(find.text('No folders here'), findsOneWidget);
    await tester.tap(find.byTooltip('Close'));
    await tester.pumpAndSettle();
    expect(find.text('2 selected'), findsOneWidget);
  });

  testWidgets('downloads a folder or a selection as a ZIP', (tester) async {
    final asked = <String>[];
    final api = createApiClient(CookieJar())..httpClientAdapter = _FakeServer();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(api),
          currentUserProvider.overrideWithBuild((ref, _) => null),
          startZipProvider.overrideWithValue((files, folders) async {
            asked.add('$files $folders');
            return 'CloudShare files.zip';
          }),
        ],
        child: MaterialApp(theme: lightTheme(), home: const DriveScreen()),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byTooltip('More for University'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Download'));
    await tester.pumpAndSettle();
    expect(find.text('Downloading CloudShare files.zip'), findsOneWidget);

    await tester.longPress(find.text('notes.pdf'));
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Select all'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Download'));
    await tester.pumpAndSettle();
    expect(find.text('2 selected'), findsNothing);
    expect(asked, ['{} {f1}', '{a1} {f1}']);
  });

  testWidgets('says when there is no connection', (tester) async {
    final server = _FakeServer()..isOffline = true;
    await _open(tester, server);
    expect(find.text('No connection'), findsOneWidget);

    server.isOffline = false;
    await tester.tap(find.text('Try again'));
    await tester.pumpAndSettle();
    expect(find.text('notes.pdf'), findsOneWidget);
  });

  testWidgets('leaves a folder that was deleted elsewhere', (tester) async {
    final api = createApiClient(CookieJar())
      ..httpClientAdapter = (_FakeServer()..isGone = true);
    final router = GoRouter(
      initialLocation: '/folder/f1',
      routes: [
        GoRoute(
          path: '/',
          builder: (context, state) => const DriveScreen(),
          routes: [
            GoRoute(
              path: 'folder/:id',
              builder: (context, state) =>
                  DriveScreen(folderId: state.pathParameters['id']),
            ),
          ],
        ),
      ],
    );
    addTearDown(router.dispose);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(api),
          currentUserProvider.overrideWithBuild((ref, _) => null),
        ],
        child: MaterialApp.router(theme: lightTheme(), routerConfig: router),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Folder not found'), findsOneWidget);

    await tester.tap(find.text('Back to My Drive'));
    await tester.pumpAndSettle();
    expect(find.text('Search your files'), findsOneWidget);
  });

  testWidgets('opens a folder, then one inside it, and goes back', (
    tester,
  ) async {
    final server = _FakeServer();
    final api = createApiClient(CookieJar())..httpClientAdapter = server;
    final router = GoRouter(
      routes: [
        GoRoute(
          path: '/',
          builder: (context, state) => const DriveScreen(),
          routes: [
            GoRoute(
              path: 'folder/:id',
              builder: (context, state) => DriveScreen(
                folderId: state.pathParameters['id'],
                title: state.extra as String?,
              ),
            ),
          ],
        ),
      ],
    );
    addTearDown(router.dispose);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(api),
          currentUserProvider.overrideWithBuild((ref, _) => null),
        ],
        child: MaterialApp.router(theme: lightTheme(), routerConfig: router),
      ),
    );
    await tester.pumpAndSettle();

    Future<void> openCard() async {
      await tester.tap(find.byType(FolderCard));
      await tester.pumpAndSettle();
    }

    await openCard();
    expect(titled('University'), findsOneWidget);
    expect(server.asked, contains('/folders?parent_id=f1&sort=date_desc'));
    expect(
      server.asked,
      contains('/files?folder_id=f1&sort=date_desc&limit=50&offset=0'),
    );

    expect(find.widgetWithText(TextButton, 'Study'), findsOneWidget);

    // One step up in the path goes back one screen
    await openCard();
    await tester.tap(find.widgetWithText(TextButton, 'Study'));
    await tester.pumpAndSettle();
    expect(titled('University'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.text('Search your files'), findsOneWidget);
  });

  testWidgets('pulling down loads again, and keeps the list if it fails', (
    tester,
  ) async {
    final server = _FakeServer()..isEmpty = true;
    await _open(tester, server);

    Future<void> pull() async {
      await tester.fling(
        find.byType(CustomScrollView),
        const Offset(0, 400),
        1000,
      );
      await tester.pumpAndSettle();
    }

    server.isEmpty = false;
    await pull();
    expect(find.text('notes.pdf'), findsOneWidget);

    server.isBroken = true;
    await pull();
    expect(find.text('notes.pdf'), findsOneWidget);
    expect(find.text('Something went wrong'), findsOneWidget);
  });

  testWidgets('loads more files while scrolling', (tester) async {
    final server = _FakeServer()..fileCount = 120;
    await _open(tester, server);

    await tester.scrollUntilVisible(find.text('file 119'), 500);
    await tester.pumpAndSettle();

    expect(find.text('file 119'), findsOneWidget);
    expect(server.asked.where((url) => url.startsWith('/files')), [
      for (final offset in [0, 50, 100])
        '/files?folder_id=null&sort=date_desc&limit=50&offset=$offset',
    ]);
  });

  testWidgets('switches to a grid of files and back', (tester) async {
    await _open(tester, _FakeServer());

    await tester.tap(find.byTooltip('Show as grid'));
    await tester.pumpAndSettle();
    expect(find.byType(FileTile), findsOneWidget);
    expect(find.byType(FileRow), findsNothing);
    expect(find.byType(FolderCard), findsOneWidget);

    await tester.tap(find.byTooltip('Show as list'));
    await tester.pumpAndSettle();
    expect(find.byType(FileRow), findsOneWidget);
  });

  testWidgets('loads more in the grid too', (tester) async {
    final server = _FakeServer()..fileCount = 60;
    await _open(tester, server);
    await tester.tap(find.byTooltip('Show as grid'));
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(find.text('file 59'), 500);
    await tester.pumpAndSettle();
    expect(find.text('file 59'), findsOneWidget);
  });

  test('remembers the chosen view', () async {
    final folder = await Directory.systemTemp.createTemp('view');
    addTearDown(() => folder.delete(recursive: true));
    ProviderContainer startApp() => ProviderContainer.test(
      overrides: [
        gridChoiceProvider.overrideWith(
          () => GridChoice(File('${folder.path}/grid_view')),
        ),
      ],
    );

    expect(startApp().read(gridChoiceProvider), isFalse);
    startApp().read(gridChoiceProvider.notifier).toggle();
    expect(startApp().read(gridChoiceProvider), isTrue);
    startApp().read(gridChoiceProvider.notifier).toggle();
    expect(startApp().read(gridChoiceProvider), isFalse);
  });

  testWidgets('sorts again when another order is chosen', (tester) async {
    final server = _FakeServer();
    await _open(tester, server);

    await tester.tap(find.text('Newest'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Largest first'));
    await tester.pumpAndSettle();

    expect(find.text('Largest'), findsOneWidget);
    expect(server.asked, contains('/folders?parent_id=null&sort=size_desc'));
    expect(
      server.asked,
      contains('/files?folder_id=null&sort=size_desc&limit=50&offset=0'),
    );
  });

  test('remembers the chosen order', () async {
    final folder = await Directory.systemTemp.createTemp('sort');
    addTearDown(() => folder.delete(recursive: true));
    ProviderContainer startApp() => ProviderContainer.test(
      overrides: [
        sortChoiceProvider.overrideWith(
          () => SortChoice(File('${folder.path}/sort_order')),
        ),
      ],
    );

    expect(startApp().read(sortChoiceProvider), SortOrder.newest);
    startApp().read(sortChoiceProvider.notifier).choose(SortOrder.nameAsc);
    expect(startApp().read(sortChoiceProvider), SortOrder.nameAsc);
  });
}
