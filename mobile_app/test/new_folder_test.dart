import 'dart:async';
import 'dart:convert';

import 'package:cloudshare/app/app.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/core/api_error.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/auth/user.dart';
import 'package:cloudshare/features/drive/icon_search.dart';
import 'package:cloudshare/features/drive/picked_file.dart';
import 'package:cloudshare/features/drive/upload.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

const _user = User(
  id: 'a1b2',
  name: 'Sam',
  email: 'sam@example.com',
  plan: 'free',
  storageUsed: 0,
  storageLimit: 1000,
  hasPassword: true,
);

class _FakeServer implements HttpClientAdapter {
  bool isBroken = false;
  int storageUsed = 0;
  final created = <Object?>[];

  ResponseBody _reply(Object body, [int status = 200]) {
    return ResponseBody.fromString(
      jsonEncode(body),
      status,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    if (options.method == 'POST') {
      if (isBroken) return _reply({'error': 'Too many folders'}, 400);
      created.add(options.data);
      return _reply({}, 201);
    }
    if (options.path == '/auth/me') {
      return _reply({
        'user': {
          'id': _user.id,
          'name': _user.name,
          'email': _user.email,
          'plan': _user.plan,
          'storage_used': storageUsed,
          'storage_limit': _user.storageLimit,
          'has_password': true,
        },
      });
    }
    if (options.path == '/folders/f1') {
      return _reply({
        'folder': {'id': 'f1', 'name': 'University'},
        'breadcrumbs': <Object>[],
      });
    }
    return _reply({
      'folders': [
        {
          'id': 'f1',
          'name': 'University',
          'icon': 'Folder',
          'color': 'blue',
          'created_at': '2026-12-01T10:00:00.000Z',
        },
      ],
      'files': <Object>[],
    });
  }

  @override
  void close({bool force = false}) {}
}

Future<void> _open(
  WidgetTester tester,
  _FakeServer server, {
  List<PickedFile> picked = const [],
  List<String>? uploaded,
  ApiError? uploadError,
  Completer<void>? uploadGate,
  List<CancelToken>? cancels,
}) async {
  final api = createApiClient(CookieJar())..httpClientAdapter = server;
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        apiClientProvider.overrideWithValue(api),
        currentUserProvider.overrideWithBuild((ref, _) => _user),
        pickFilesProvider.overrideWithValue(() async => picked),
        takePhotoProvider.overrideWithValue(
          () async => [(name: 'Photo 1.jpg', path: '/p.jpg', size: 4)],
        ),
        uploadFileProvider.overrideWithValue((
          file, {
          folderId,
          onProgress,
          cancel,
        }) async {
          cancels?.add(cancel!);
          onProgress?.call(0.5);
          await uploadGate?.future;
          if (uploadError != null) throw uploadError;
          uploaded?.add('${file.name} in $folderId');
        }),
        pickMediaProvider.overrideWithValue(
          () async => [(name: 'beach.jpg', path: '/beach.jpg', size: 3)],
        ),
      ],
      child: const CloudShareApp(),
    ),
  );
  await tester.pumpAndSettle();
}

// The + button, then New folder in its menu
Future<void> _openSheet(WidgetTester tester) async {
  await _tap(tester, find.byType(FloatingActionButton));
  await _tap(tester, find.text('New folder'));
}

Future<void> _tap(WidgetTester tester, Finder finder) async {
  await tester.ensureVisible(finder);
  await tester.pumpAndSettle();
  await tester.tap(finder);
  await tester.pumpAndSettle();
}

void main() {
  test('finds icons by the words in their names', () {
    expect(iconLabel('ShoppingCart'), 'shopping cart');
    expect(searchIcons('').first, 'Folder');
    expect(searchIcons('cart shop'), contains('ShoppingCart'));
    expect(searchIcons('zzzz'), isEmpty);
  });

  test('names a camera photo by its time', () {
    expect(
      photoName('a1b2.png', DateTime(2026, 3, 5, 9, 7, 4)),
      'Photo 2026-03-05 09-07-04.png',
    );
  });

  testWidgets('selecting hides the tabs and the + button', (tester) async {
    await _open(tester, _FakeServer());
    await tester.longPress(find.text('University'));
    await tester.pumpAndSettle();
    expect(find.byType(NavigationBar), findsNothing);
    expect(find.byType(FloatingActionButton), findsNothing);

    await _tap(tester, find.byTooltip('Stop selecting'));
    expect(find.byType(NavigationBar), findsOneWidget);
    expect(find.byType(FloatingActionButton), findsOneWidget);
  });

  testWidgets('the + button offers what can be added', (tester) async {
    final uploaded = <String>[];
    await _open(tester, _FakeServer(), uploaded: uploaded);
    await _tap(tester, find.byType(FloatingActionButton));

    expect(find.text('Add to My Drive'), findsOneWidget);
    for (final label in ['Upload files', 'Photos and videos', 'New folder']) {
      expect(find.text(label), findsOneWidget);
    }
    await _tap(tester, find.text('Take a photo'));
    expect(uploaded, ['Photo 1.jpg in null']);
  });

  testWidgets('uploads the picked files to the open folder', (tester) async {
    final uploaded = <String>[];
    await _open(
      tester,
      _FakeServer(),
      uploaded: uploaded,
      picked: [
        (name: 'a.pdf', path: '/a.pdf', size: 1),
        (name: 'b.pdf', path: '/b.pdf', size: 2),
      ],
    );
    await _tap(tester, find.text('University'));
    await _tap(tester, find.byType(FloatingActionButton));
    await _tap(tester, find.text('Upload files'));

    expect(uploaded, ['a.pdf in f1', 'b.pdf in f1']);
    expect(find.text('Uploaded 2 files'), findsOneWidget);
  });

  testWidgets('queues more files while uploading', (tester) async {
    final gate = Completer<void>();
    final uploaded = <String>[];
    await _open(
      tester,
      _FakeServer(),
      uploadGate: gate,
      uploaded: uploaded,
      picked: [(name: 'a.pdf', path: '/a.pdf', size: 10)],
    );
    await _tap(tester, find.byType(FloatingActionButton));
    await _tap(tester, find.text('Upload files'));
    expect(find.text('Uploading a.pdf'), findsOneWidget);
    expect(find.text('50%'), findsOneWidget);

    await _tap(tester, find.byType(FloatingActionButton));
    await _tap(tester, find.text('Photos and videos'));
    expect(find.text('Uploading 1 of 2'), findsOneWidget);

    await _tap(tester, find.text('Uploading 1 of 2'));
    expect(find.text('In progress'), findsOneWidget);
    expect(find.text('5 B of 10 B'), findsOneWidget);
    expect(find.text('Waiting'), findsOneWidget);

    gate.complete();
    await tester.pumpAndSettle();
    expect(uploaded, ['a.pdf in null', 'beach.jpg in null']);
    expect(find.text('Done'), findsOneWidget);
    expect(find.byIcon(LucideIcons.circleCheck), findsNWidgets(2));
  });

  testWidgets('keeps a failed upload on the card until seen', (tester) async {
    await _open(
      tester,
      _FakeServer(),
      uploadError: const ApiError('Not enough storage space'),
    );
    await _tap(tester, find.byType(FloatingActionButton));
    await _tap(tester, find.text('Photos and videos'));

    await _tap(tester, find.text('1 upload failed'));
    expect(find.text('Not enough storage space'), findsOneWidget);

    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.text('1 upload failed'), findsNothing);
  });

  testWidgets('cancels an upload and goes on to the next', (tester) async {
    final gate = Completer<void>();
    final cancels = <CancelToken>[];
    await _open(
      tester,
      _FakeServer(),
      uploadGate: gate,
      cancels: cancels,
      picked: [
        (name: 'a.pdf', path: '/a.pdf', size: 10),
        (name: 'b.pdf', path: '/b.pdf', size: 10),
      ],
    );
    await _tap(tester, find.byType(FloatingActionButton));
    await _tap(tester, find.text('Upload files'));
    await _tap(tester, find.text('Uploading 1 of 2'));

    await _tap(tester, find.byTooltip('Cancel upload').first);
    expect(cancels.first.isCancelled, isTrue);
    expect(find.text('a.pdf'), findsNothing);

    gate.complete();
    await tester.pumpAndSettle();
    expect(find.text('b.pdf'), findsOneWidget);
    expect(find.byIcon(LucideIcons.circleCheck), findsOneWidget);
  });

  testWidgets('retries a failed upload', (tester) async {
    final cancels = <CancelToken>[];
    await _open(
      tester,
      _FakeServer(),
      uploadError: const ApiError('Not enough storage space'),
      cancels: cancels,
    );
    await _tap(tester, find.byType(FloatingActionButton));
    await _tap(tester, find.text('Photos and videos'));
    await _tap(tester, find.text('1 upload failed'));

    await _tap(tester, find.text('Retry'));
    expect(cancels, hasLength(2));
    // It failed again, and is listed once
    expect(find.text('beach.jpg'), findsOneWidget);
  });

  testWidgets('says when the storage is full, without sending', (tester) async {
    final uploaded = <String>[];
    await _open(tester, _FakeServer()..storageUsed = 998, uploaded: uploaded);
    await _tap(tester, find.byType(FloatingActionButton));
    await _tap(tester, find.text('Photos and videos'));
    await _tap(tester, find.text('1 upload failed'));

    expect(find.text('Not enough storage space (2 B free)'), findsOneWidget);
    expect(uploaded, isEmpty);
  });

  testWidgets('asks before uploading shared files', (tester) async {
    const channel = MethodChannel('cloudshare/shared');
    final messenger = tester.binding.defaultBinaryMessenger;
    messenger.setMockMethodCallHandler(
      channel,
      (_) async => {
        'files': [
          {'name': 'cv.pdf', 'path': '/cv.pdf', 'size': 3},
        ],
      },
    );
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
    final uploaded = <String>[];
    await _open(tester, _FakeServer(), uploaded: uploaded);

    expect(find.text('Upload 1 file'), findsOneWidget);
    expect(uploaded, isEmpty);
    await _tap(tester, find.text('Upload to My Drive'));
    expect(uploaded, ['cv.pdf in null']);
  });

  testWidgets('creates a folder with a colour and icon', (tester) async {
    final server = _FakeServer();
    await _open(tester, server);

    await _openSheet(tester);
    await _tap(tester, find.text('Create folder'));
    expect(find.text('Name is required'), findsOneWidget);

    await tester.enterText(find.byType(TextFormField), ' Taxes ');
    await _tap(tester, find.byTooltip('indigo'));
    await _tap(tester, find.byTooltip('briefcase'));
    await _tap(tester, find.text('Create folder'));

    expect(server.created, [
      {
        'name': 'Taxes',
        'parent_id': null,
        'icon': 'Briefcase',
        'color': 'indigo',
      },
    ]);
    expect(find.text('New folder'), findsNothing);
  });

  testWidgets('creates inside the open folder and shows problems', (
    tester,
  ) async {
    final server = _FakeServer()..isBroken = true;
    await _open(tester, server);
    await _tap(tester, find.text('University'));

    await _openSheet(tester);
    await tester.enterText(find.byType(TextFormField), 'Notes');
    await _tap(tester, find.text('Create folder'));
    expect(find.text('Too many folders'), findsOneWidget);

    server.isBroken = false;
    await _tap(tester, find.text('Create folder'));
    expect((server.created.single! as Map)['parent_id'], 'f1');
  });
}
