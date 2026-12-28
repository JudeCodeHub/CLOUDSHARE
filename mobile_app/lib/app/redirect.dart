import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../features/auth/user.dart';
import 'router.dart';

// The screens for people who aren't logged in
const _loggedOutScreens = {
  Routes.welcome,
  Routes.login,
  Routes.register,
  Routes.forgotPassword,
};

// Where to go instead, or null to stay
String? redirectFor(
  AsyncValue<User?> user,
  String path, {
  required bool hasLoggedIn,
}) {
  // Still asking the server, or it couldn't be reached
  if (!user.hasValue) return path == Routes.splash ? null : Routes.splash;

  final isLoggedOutScreen = _loggedOutScreens.contains(path);
  if (user.value == null) {
    if (isLoggedOutScreen) return null;
    // Welcome is only for people new to the app
    return hasLoggedIn ? Routes.login : Routes.welcome;
  }
  if (isLoggedOutScreen || path == Routes.splash) return Routes.drive;
  return null;
}
