import 'dart:convert';

// The same checks as the server, so mistakes show before sending
final _email = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');

String? checkEmail(String? value) {
  final email = value?.trim() ?? '';
  if (email.isEmpty) return 'Email is required';
  if (!_email.hasMatch(email)) return 'Enter a valid email address';
  return null;
}

String? checkPassword(String? value) {
  return (value ?? '').isEmpty ? 'Password is required' : null;
}

String? checkName(String? value) {
  final name = value?.trim() ?? '';
  if (name.isEmpty) return 'Name is required';
  if (name.length > 100) return 'Name is too long';
  return null;
}

// Only for choosing a password, not for logging in
String? checkNewPassword(String? value) {
  final password = value ?? '';
  if (password.isEmpty) return 'Password is required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  // The server can't use more than 72 bytes
  if (utf8.encode(password).length > 72) return 'Password is too long';
  return null;
}
