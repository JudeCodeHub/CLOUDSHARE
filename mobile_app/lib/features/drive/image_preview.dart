import 'dart:async';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../../widgets/state_views.dart';
import 'drive_file.dart';

typedef PreviewImage = ImageProvider Function(DriveFile file, String url);

// The full picture, kept on the phone after the first time
final previewImageProvider = Provider<PreviewImage>((ref) {
  return (file, url) => ResizeImage(
    CachedNetworkImageProvider(
      url,
      // The address changes on every load, but the picture stays the same
      cacheKey: 'preview-${file.id}',
    ),
    // Full-size camera photos take 50 MB of memory each; this is still sharp
    width: _maxSide,
    height: _maxSide,
    policy: ResizeImagePolicy.fit,
  );
});

const _maxSide = 2560;

// A picture that can be pinched or double tapped to zoom
class ImagePreview extends ConsumerStatefulWidget {
  const ImagePreview({
    super.key,
    required this.file,
    required this.url,
    this.onHeld,
  });

  final DriveFile file;
  final String url;
  // True while zoomed or pinching, when a drag must not turn the page
  final ValueChanged<bool>? onHeld;

  @override
  ConsumerState<ImagePreview> createState() => _ImagePreviewState();
}

class _ImagePreviewState extends ConsumerState<ImagePreview> {
  static const _doubleTapScale = 2.5;

  final _zoom = TransformationController();
  Offset _tapped = Offset.zero;
  // Goes up to load the picture again after a failure
  int _attempt = 0;
  int _fingers = 0;
  bool _isHeld = false;

  @override
  void initState() {
    super.initState();
    _zoom.addListener(_checkHeld);
  }

  void _checkHeld() {
    final isHeld = _fingers > 1 || _zoom.value.getMaxScaleOnAxis() > 1.01;
    if (isHeld == _isHeld) return;
    _isHeld = isHeld;
    widget.onHeld?.call(isHeld);
  }

  void _countFinger(int change) {
    _fingers += change;
    _checkHeld();
  }

  @override
  void dispose() {
    _zoom.dispose();
    super.dispose();
  }

  // Zooms in on the tapped spot, or back out
  void _doubleTap() {
    if (!_zoom.value.isIdentity()) {
      _zoom.value = Matrix4.identity();
      return;
    }
    const shift = 1 - _doubleTapScale;
    _zoom.value = Matrix4.identity()
      ..translateByDouble(_tapped.dx * shift, _tapped.dy * shift, 0, 1)
      ..scaleByDouble(_doubleTapScale, _doubleTapScale, 1, 1);
  }

  @override
  Widget build(BuildContext context) {
    final image = ref.watch(previewImageProvider)(widget.file, widget.url);

    return Listener(
      onPointerDown: (_) => _countFinger(1),
      onPointerUp: (_) => _countFinger(-1),
      onPointerCancel: (_) => _countFinger(-1),
      child: GestureDetector(
        onDoubleTapDown: (details) => _tapped = details.localPosition,
        onDoubleTap: _doubleTap,
        child: InteractiveViewer(
          transformationController: _zoom,
          maxScale: 5,
          child: SizedBox.expand(
            child: Image(
              key: ValueKey(_attempt),
              image: image,
              fit: BoxFit.contain,
              semanticLabel: widget.file.name,
              frameBuilder: (context, child, frame, wasLoaded) =>
                  wasLoaded || frame != null ? child : const LoadingView(),
              errorBuilder: (context, error, stackTrace) => ErrorView(
                icon: LucideIcons.imageOff,
                title: "Couldn't show this picture",
                message: 'Check your internet, then try again.',
                onRetry: () {
                  unawaited(image.evict());
                  setState(() => _attempt++);
                },
              ),
            ),
          ),
        ),
      ),
    );
  }
}
