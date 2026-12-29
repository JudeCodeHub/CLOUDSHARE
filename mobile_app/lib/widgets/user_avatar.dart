import 'package:cached_network_image/cached_network_image.dart';
import 'package:material_ui/material_ui.dart';

import '../features/auth/user.dart';

// The person's picture, or their initials without one
class UserAvatar extends StatelessWidget {
  const UserAvatar({super.key, required this.user, required this.radius});

  final User? user;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final initials = (user?.name ?? '')
        .split(' ')
        .where((word) => word.isNotEmpty)
        .take(2)
        .map((word) => word.characters.first.toUpperCase())
        .join();

    return CircleAvatar(
      radius: radius,
      backgroundColor: colors.primaryContainer,
      foregroundColor: colors.onPrimaryContainer,
      foregroundImage: switch (user?.avatarUrl) {
        final url? => CachedNetworkImageProvider(url),
        null => null,
      },
      child: Text(initials, style: TextStyle(fontSize: radius * 0.7)),
    );
  }
}
