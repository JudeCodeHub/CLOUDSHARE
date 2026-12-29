import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_sign_in/google_sign_in.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../../core/cookie_store.dart';
import '../../core/first_visit.dart';
import '../../core/session.dart';
import '../drive/thumbnails.dart';
import 'user.dart';

// Null when nobody is logged in
Future<User?> fetchCurrentUser(Dio api) async {
  try {
    final response = await api.get<Map<String, dynamic>>('/auth/me');
    return User.fromJson(response.data!['user'] as Map<String, dynamic>);
  } on DioException catch (error) {
    final problem = ApiError.from(error);
    if (problem.isLoggedOut) return null;
    throw problem;
  }
}

class CurrentUser extends AsyncNotifier<User?> {
  @override
  Future<User?> build() async {
    // Asks again when a request finds that the login is over
    ref.watch(sessionEndedProvider);
    final user = await fetchCurrentUser(ref.watch(apiClientProvider));
    if (user != null) ref.read(hasLoggedInProvider.notifier).remember();
    return user;
  }

  // Gets the latest plan and storage, keeping what is there if it can't
  Future<void> refresh() async {
    try {
      final user = await fetchCurrentUser(ref.read(apiClientProvider));
      // Not if someone logged out or in while it was asking
      if (user != null && user.id == state.value?.id) state = AsyncData(user);
    } on ApiError catch (error) {
      debugPrint('Could not refresh the account: $error');
    }
  }

  // Works without a connection too
  Future<void> logOut() async {
    final api = ref.read(apiClientProvider);
    final cookieJar = ref.read(cookieJarProvider);
    try {
      await api.post<void>('/auth/logout');
    } on DioException {
      // The server couldn't be told; forgetting the cookie still logs out here
    }
    await _forget(cookieJar);
  }

  // Needs the password, or the email of someone who only uses Google
  Future<void> deleteAccount(Map<String, String> confirmation) async {
    try {
      await ref
          .read(apiClientProvider)
          .post<void>('/auth/delete-account', data: confirmation);
    } on DioException catch (error) {
      throw ApiError.from(error);
    }
    await _forget(ref.read(cookieJarProvider));
  }

  // Removes what this phone keeps about the account
  Future<void> _forget(CookieJar cookieJar) async {
    await cookieJar.deleteAll();
    try {
      await ref.read(clearThumbnailsProvider)();
    } on Object catch (error) {
      debugPrint('Could not clear the thumbnails: $error');
    }
    // So the next Google login asks which account again
    try {
      await GoogleSignIn.instance.signOut();
    } on Object catch (error) {
      debugPrint('Google sign out: $error');
    }
    state = const AsyncData(null);
  }
}

final currentUserProvider = AsyncNotifierProvider<CurrentUser, User?>(
  CurrentUser.new,
  // Show the problem at once instead of trying again in the background
  retry: (_, _) => null,
);
