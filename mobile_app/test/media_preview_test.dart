import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/core/format.dart';
import 'package:cloudshare/features/drive/media_preview.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:video_player_platform_interface/video_player_platform_interface.dart';

class _FakePlayer extends VideoPlayerPlatform {
  bool isBroken = false;
  final calls = <String>[];

  @override
  Future<void> init() async {}

  @override
  Future<int?> createWithOptions(VideoCreationOptions options) async => 1;

  @override
  Stream<VideoEvent> videoEventsFor(int playerId) => isBroken
      ? Stream.error(PlatformException(code: 'video', message: 'no video'))
      : Stream.value(
          VideoEvent(
            eventType: VideoEventType.initialized,
            duration: const Duration(minutes: 2, seconds: 8),
            size: const Size(1600, 900),
          ),
        );

  @override
  Future<void> play(int playerId) async => calls.add('play');

  @override
  Future<void> pause(int playerId) async => calls.add('pause');

  @override
  Future<void> setLooping(int playerId, bool looping) async {}

  @override
  Future<void> setVolume(int playerId, double volume) async {}

  @override
  Future<void> setPlaybackSpeed(int playerId, double speed) async {}

  @override
  Future<Duration> getPosition(int playerId) async => Duration.zero;

  @override
  Future<void> dispose(int playerId) async {}

  @override
  Widget buildViewWithOptions(VideoViewOptions options) =>
      const SizedBox.expand();
}

Future<void> _open(
  WidgetTester tester,
  _FakePlayer player, {
  bool isAudio = false,
}) async {
  VideoPlayerPlatform.instance = player;
  await tester.pumpWidget(
    MaterialApp(
      theme: lightTheme(),
      home: Scaffold(
        body: MediaPreview(url: 'http://a/b.mp4', isAudio: isAudio),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  test('writes how long something plays', () {
    expect(formatDuration(const Duration(seconds: 41)), '0:41');
    expect(
      formatDuration(const Duration(hours: 1, minutes: 2, seconds: 5)),
      '1:02:05',
    );
  });

  testWidgets('plays and pauses with a tap', (tester) async {
    final player = _FakePlayer();
    await _open(tester, player);
    expect(find.text('2:08'), findsOneWidget);

    await tester.tap(find.byTooltip('Play'));
    await tester.pumpAndSettle();
    expect(player.calls.last, 'play');
    expect(find.byTooltip('Play'), findsNothing);

    await tester.tap(find.byType(AspectRatio), warnIfMissed: false);
    await tester.pumpAndSettle();
    expect(player.calls.last, 'pause');
    // Takes the player away, with its timers
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('plays and pauses audio with its button', (tester) async {
    final player = _FakePlayer();
    await _open(tester, player, isAudio: true);

    await tester.tap(find.byTooltip('Play'));
    await tester.pumpAndSettle();
    expect(player.calls.last, 'play');
    await tester.tap(find.byTooltip('Pause'));
    await tester.pumpAndSettle();
    expect(player.calls.last, 'pause');
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('says when a video cannot be played', (tester) async {
    await _open(tester, _FakePlayer()..isBroken = true);

    expect(find.text("Couldn't play this video"), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });
}
