import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../features/auth/current_user.dart';
import '../features/auth/splash_screen.dart';
import '../widgets/coming_soon_screen.dart';
import '../widgets/home_shell.dart';
import '../widgets/server_status.dart';
import 'redirect.dart';

// Every screen's address
abstract final class Routes {
  static const splash = '/splash';
  static const welcome = '/welcome';
  static const login = '/login';
  static const register = '/register';
  static const forgotPassword = '/forgot-password';
  static const drive = '/';
  static const folder = '/folder';
  static const shared = '/shared';
  static const trash = '/trash';
  static const settings = '/settings';
}

final routerProvider = Provider<GoRouter>((ref) {
  GoRoute screen(
    String path,
    String title, {
    List<(String, String)> links = const [],
    List<RouteBase> routes = const [],
    Widget? footer,
  }) {
    return GoRoute(
      path: path,
      builder: (context, state) =>
          ComingSoonScreen(title: title, links: links, footer: footer),
      routes: routes,
    );
  }

  // Checks the address again whenever the login changes
  final loginChanged = ValueNotifier(0);
  ref.listen(currentUserProvider, (_, _) => loginChanged.value++);
  ref.onDispose(loginChanged.dispose);

  final router = GoRouter(
    initialLocation: Routes.splash,
    refreshListenable: loginChanged,
    redirect: (context, state) =>
        redirectFor(ref.read(currentUserProvider), state.uri.path),
    routes: [
      GoRoute(
        path: Routes.splash,
        builder: (context, state) => const SplashScreen(),
      ),
      screen(
        Routes.welcome,
        'CloudShare',
        footer: const ServerStatus(),
        links: [('Log in', Routes.login), ('Create account', Routes.register)],
      ),
      screen(
        Routes.login,
        'Log in',
        links: [('Forgot password', Routes.forgotPassword)],
      ),
      screen(Routes.register, 'Create account'),
      screen(Routes.forgotPassword, 'Forgot password'),
      // The four tabs; each one remembers where you were
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => HomeShell(shell: shell),
        branches: [
          StatefulShellBranch(
            routes: [
              screen(
                Routes.drive,
                'My Drive',
                links: [('Open a folder', Routes.folder)],
                routes: [screen('folder', 'A folder')],
              ),
            ],
          ),
          StatefulShellBranch(routes: [screen(Routes.shared, 'Shared links')]),
          StatefulShellBranch(routes: [screen(Routes.trash, 'Trash')]),
          StatefulShellBranch(routes: [screen(Routes.settings, 'Settings')]),
        ],
      ),
    ],
  );
  ref.onDispose(router.dispose);
  return router;
});
