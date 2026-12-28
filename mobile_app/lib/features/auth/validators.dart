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
