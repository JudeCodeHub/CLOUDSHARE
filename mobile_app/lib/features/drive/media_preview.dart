import 'dart:async';

import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:video_player/video_player.dart';

import '../../core/format.dart';
import '../../widgets/state_views.dart';
import 'file_kind.dart';

// Plays a video or a sound from its address; the video player does both
class MediaPreview extends StatefulWidget {
  const MediaPreview({super.key, required this.url, this.isAudio = false});

  final String url;
  // A sound has no picture, so a music note stands in for it
  final bool isAudio;

  @override
  State<MediaPreview> createState() => _MediaPreviewState();
}

class _MediaPreviewState extends State<MediaPreview> {
  late VideoPlayerController _media;
  late Future<void> _ready;

  @override
  void initState() {
    super.initState();
    _load();
  }

  void _load() {
    _media = VideoPlayerController.networkUrl(Uri.parse(widget.url));
    _ready = _media.initialize();
  }

  @override
  void dispose() {
    unawaited(_media.dispose());
    super.dispose();
  }

  void _retry() {
    unawaited(_media.dispose());
    setState(_load);
  }

  Future<void> _playOrPause() async {
    final value = _media.value;
    if (value.isPlaying) return _media.pause();
    // Starts over after the end
    if (value.position >= value.duration) await _media.seekTo(Duration.zero);
    await _media.play();
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder(
      future: _ready,
      builder: (context, snapshot) {
        if (snapshot.connectionState != ConnectionState.done) {
          return const LoadingView();
        }
        return ValueListenableBuilder(
          valueListenable: _media,
          builder: (context, value, _) {
            if (snapshot.hasError || value.hasError) {
              return ErrorView(
                icon: widget.isAudio
                    ? LucideIcons.volumeX
                    : LucideIcons.videoOff,
                title: widget.isAudio
                    ? "Couldn't play this audio"
                    : "Couldn't play this video",
                message: 'Check your internet, then try again.',
                onRetry: _retry,
              );
            }
            return _player(context, value);
          },
        );
      },
    );
  }

  // Over a video it only shows while paused; for a sound it also pauses
  Widget _playButton(bool isPlaying, Color color) {
    return IconButton.filled(
      tooltip: isPlaying ? 'Pause' : 'Play',
      onPressed: _playOrPause,
      style: IconButton.styleFrom(
        backgroundColor: color,
        foregroundColor: Colors.white,
        fixedSize: const Size.square(64),
      ),
      icon: Icon(isPlaying ? LucideIcons.pause : LucideIcons.play, size: 28),
    );
  }

  Widget _picture(VideoPlayerValue value) {
    return GestureDetector(
      // The picture itself doesn't take taps
      behavior: HitTestBehavior.opaque,
      onTap: _playOrPause,
      child: AspectRatio(
        aspectRatio: value.aspectRatio,
        child: Stack(
          alignment: Alignment.center,
          children: [
            VideoPlayer(_media),
            if (!value.isPlaying) _playButton(false, Colors.black54),
          ],
        ),
      ),
    );
  }

  Widget _player(BuildContext context, VideoPlayerValue value) {
    final style = Theme.of(context).textTheme.bodySmall;

    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (widget.isAudio) ...[
          KindTile(FileKind.audio, size: 120),
          const SizedBox(height: 32),
          _playButton(value.isPlaying, Theme.of(context).colorScheme.primary),
          const SizedBox(height: 16),
        ] else
          Flexible(child: _picture(value)),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
          child: Column(
            children: [
              VideoProgressIndicator(
                _media,
                allowScrubbing: true,
                // Tall enough to drag with a finger
                padding: const EdgeInsets.symmetric(vertical: 10),
                colors: VideoProgressColors(
                  playedColor: Theme.of(context).colorScheme.primary,
                ),
              ),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(formatDuration(value.position), style: style),
                  Text(formatDuration(value.duration), style: style),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}
