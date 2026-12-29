import 'dart:async';

import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:video_player/video_player.dart';

import '../../core/format.dart';
import '../../widgets/state_views.dart';

// Plays a video from its address; tap to play or pause
class VideoPreview extends StatefulWidget {
  const VideoPreview({super.key, required this.url});

  final String url;

  @override
  State<VideoPreview> createState() => _VideoPreviewState();
}

class _VideoPreviewState extends State<VideoPreview> {
  late VideoPlayerController _video;
  late Future<void> _ready;

  @override
  void initState() {
    super.initState();
    _load();
  }

  void _load() {
    _video = VideoPlayerController.networkUrl(Uri.parse(widget.url));
    _ready = _video.initialize();
  }

  @override
  void dispose() {
    unawaited(_video.dispose());
    super.dispose();
  }

  void _retry() {
    unawaited(_video.dispose());
    setState(_load);
  }

  Future<void> _playOrPause() async {
    final value = _video.value;
    if (value.isPlaying) return _video.pause();
    // Starts over after the end
    if (value.position >= value.duration) await _video.seekTo(Duration.zero);
    await _video.play();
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
          valueListenable: _video,
          builder: (context, value, _) {
            if (snapshot.hasError || value.hasError) {
              return ErrorView(
                icon: LucideIcons.videoOff,
                title: "Couldn't play this video",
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

  Widget _player(BuildContext context, VideoPlayerValue value) {
    final style = Theme.of(context).textTheme.bodySmall;

    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Flexible(
          child: GestureDetector(
            // The picture itself doesn't take taps
            behavior: HitTestBehavior.opaque,
            onTap: _playOrPause,
            child: AspectRatio(
              aspectRatio: value.aspectRatio,
              child: Stack(
                alignment: Alignment.center,
                children: [
                  VideoPlayer(_video),
                  if (!value.isPlaying)
                    IconButton.filled(
                      tooltip: 'Play',
                      onPressed: _playOrPause,
                      style: IconButton.styleFrom(
                        backgroundColor: Colors.black54,
                        foregroundColor: Colors.white,
                        fixedSize: const Size.square(64),
                      ),
                      icon: const Icon(LucideIcons.play, size: 28),
                    ),
                ],
              ),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
          child: Column(
            children: [
              VideoProgressIndicator(
                _video,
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
