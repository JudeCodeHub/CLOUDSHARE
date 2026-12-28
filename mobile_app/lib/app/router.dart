import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../widgets/coming_soon_screen.dart';

// Every screen's address
abstract final class Routes {
  static const welcome = '/welcome';
  static const login = '/login';
  static const register = '/register';
  static const forgotPassword = '/forgot-password';
  static const drive = '/';
  static const shared = '/shared';
  static const trash = '/trash';
  static const settings = '/settings';
}

final routerProvider = Provider<GoRouter>((ref) {
  GoRoute screen(
    String path,
    String title, [
    List<(String, String)> links = const [],
  ]) {
    return GoRoute(
      path: path,
      builder: (context, state) => ComingSoonScreen(title: title, links: links),
    );
  }

  final router = GoRouter(
    // Starts at the drive for logged-in users from step 37
    initialLocation: Routes.welcome,
    routes: [
      screen(Routes.welcome, 'CloudShare', [
        ('Log in', Routes.login),
        ('Create account', Routes.register),
        ('Open the app', Routes.drive),
      ]),
      screen(Routes.login, 'Log in', [
        ('Forgot password', Routes.forgotPassword),
      ]),
      screen(Routes.register, 'Create account'),
      screen(Routes.forgotPassword, 'Forgot password'),
      screen(Routes.drive, 'My Drive', [
        ('Shared links', Routes.shared),
        ('Trash', Routes.trash),
        ('Settings', Routes.settings),
      ]),
      screen(Routes.shared, 'Shared links'),
      screen(Routes.trash, 'Trash'),
      screen(Routes.settings, 'Settings'),
    ],
  );
  ref.onDispose(router.dispose);
  return router;
});
