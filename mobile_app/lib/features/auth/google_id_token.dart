import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api_error.dart';

// Shows Google's account picker; null if it is closed without choosing
typedef GoogleIdToken = Future<String?> Function(String webClientId);

// Google allows setting up only once while the app runs
Future<void>? _setUp;

Future<String?> _pickAccount(String webClientId) async {
  try {
    await (_setUp ??= GoogleSignIn.instance.initialize(
      serverClientId: webClientId,
    ));
    final account = await GoogleSignIn.instance.authenticate();
    return account.authentication.idToken;
  } on GoogleSignInException catch (error) {
    // A wrong setup in Google Cloud can show up as "canceled" too
    debugPrint('Google sign in: $error');
    if (error.code == GoogleSignInExceptionCode.canceled) return null;
    throw const ApiError('Google login failed');
  }
}

final googleIdTokenProvider = Provider<GoogleIdToken>((ref) => _pickAccount);
