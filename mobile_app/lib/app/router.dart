import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../core/first_visit.dart';
import '../features/auth/current_user.dart';
import '../features/auth/forgot_password_screen.dart';
import '../features/auth/login_screen.dart';
import '../features/auth/register_screen.dart';
import '../features/auth/splash_screen.dart';
import '../features/auth/welcome_screen.dart';
import '../features/drive/drive_screen.dart';
import '../features/drive/uploads_screen.dart';
import '../features/search/search_screen.dart';
import '../features/settings/delete_account_screen.dart';
import '../features/settings/devices_screen.dart';
import '../features/settings/profile_screen.dart';
import '../features/settings/settings_screen.dart';
import '../features/settings/storage_screen.dart';
import '../features/shares/shares_screen.dart';
import '../features/trash/trash_screen.dart';
import '../widgets/home_shell.dart';
import 'redirect.dart';

// Every screen's address
abstract final class Routes {
  static const splash = '/splash';
  static const welcome = '/welcome';
  static const login = '/login';
  static const register = '/register';
  static const forgotPassword = '/forgot-password';
  static const drive = '/';
  static const search = '/search';
  static String folder(String id) => '/folder/$id';
  static const shared = '/shared';
  static const trash = '/trash';
  static const settings = '/settings';
  static const profile = '/settings/profile';
  static const devices = '/settings/devices';
  static const storage = '/settings/storage';
  static const deleteAccount = '/settings/delete';
  static const uploads = '/uploads';
}

final routerProvider = Provider<GoRouter>((ref) {
  // Checks the address again whenever the login changes
  final loginChanged = ValueNotifier(0);
  ref.listen(currentUserProvider, (_, _) => loginChanged.value++);
  ref.onDispose(loginChanged.dispose);

  final router = GoRouter(
    initialLocation: Routes.splash,
    refreshListenable: loginChanged,
    redirect: (context, state) => redirectFor(
      ref.read(currentUserProvider),
      state.uri.path,
      hasLoggedIn: ref.read(hasLoggedInProvider),
    ),
    routes: [
      GoRoute(
        path: Routes.splash,
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: Routes.welcome,
        builder: (context, state) => const WelcomeScreen(),
      ),
      GoRoute(
        path: Routes.login,
        builder: (context, state) => const LoginScreen(),
      ),
      GoRoute(
        path: Routes.register,
        builder: (context, state) => const RegisterScreen(),
      ),
      GoRoute(
        path: Routes.forgotPassword,
        builder: (context, state) => const ForgotPasswordScreen(),
      ),
      GoRoute(
        path: Routes.uploads,
        builder: (context, state) => const UploadsScreen(),
      ),
      // The four tabs; each one remembers where you were
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => HomeShell(shell: shell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: Routes.drive,
                builder: (context, state) => const DriveScreen(),
                routes: [
                  GoRoute(
                    path: 'search',
                    builder: (context, state) => const SearchScreen(),
                  ),
                  GoRoute(
                    path: 'folder/:id',
                    builder: (context, state) => DriveScreen(
                      folderId: state.pathParameters['id'],
                      // Passed along by the card that was tapped
                      title: state.extra as String?,
                    ),
                  ),
                ],
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: Routes.shared,
                builder: (context, state) => const SharesScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: Routes.trash,
                builder: (context, state) => const TrashScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: Routes.settings,
                builder: (context, state) => const SettingsScreen(),
                routes: [
                  GoRoute(
                    path: 'profile',
                    builder: (context, state) => const ProfileScreen(),
                  ),
                  GoRoute(
                    path: 'devices',
                    builder: (context, state) => const DevicesScreen(),
                  ),
                  GoRoute(
                    path: 'storage',
                    builder: (context, state) => const StorageScreen(),
                  ),
                  GoRoute(
                    path: 'delete',
                    builder: (context, state) => const DeleteAccountScreen(),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    ],
  );
  ref.onDispose(router.dispose);
  return router;
});
