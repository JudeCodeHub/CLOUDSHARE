import 'package:material_ui/material_ui.dart';

import 'folder_card.dart';

// Grey shapes where the folders and files will appear
class DriveSkeleton extends StatelessWidget {
  const DriveSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    final cardHeight = FolderCard.heightFor(context);

    return Semantics(
      label: 'Loading',
      child: ListView(
        physics: const NeverScrollableScrollPhysics(),
        // The top gap is where the sort and view buttons will be
        padding: const EdgeInsets.fromLTRB(16, 48, 16, 0),
        children: [
          const _Heading(),
          for (var row = 0; row < 2; row++)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(
                spacing: 10,
                children: [
                  for (var column = 0; column < 2; column++)
                    Expanded(child: _Box(height: cardHeight, radius: 16)),
                ],
              ),
            ),
          const _Heading(),
          for (var row = 0; row < 4; row++) const _FileRowShape(),
        ],
      ),
    );
  }
}

class _Heading extends StatelessWidget {
  const _Heading();

  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.fromLTRB(0, 14, 0, 10),
      child: Align(
        alignment: Alignment.centerLeft,
        child: _Box(width: 64, height: 13, radius: 6),
      ),
    );
  }
}

class _FileRowShape extends StatelessWidget {
  const _FileRowShape();

  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.symmetric(vertical: 14),
      child: Row(
        spacing: 16,
        children: [
          _Box(width: 40, height: 40),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 8,
              children: [
                FractionallySizedBox(widthFactor: 0.7, child: _Box(height: 12)),
                FractionallySizedBox(
                  widthFactor: 0.35,
                  child: _Box(height: 10),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Box extends StatelessWidget {
  const _Box({this.width, required this.height, this.radius = 10});

  final double? width;
  final double height;
  final double radius;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(radius),
      ),
    );
  }
}
