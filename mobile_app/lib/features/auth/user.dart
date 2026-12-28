// The logged in person, as the server sends them
class User {
  const User({
    required this.id,
    required this.name,
    required this.email,
    required this.plan,
    required this.storageUsed,
    required this.storageLimit,
    required this.hasPassword,
    this.avatarUrl,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'] as String,
      name: json['name'] as String,
      email: json['email'] as String,
      plan: json['plan'] as String,
      storageUsed: json['storage_used'] as int,
      storageLimit: json['storage_limit'] as int,
      // False for people who have only used Google
      hasPassword: json['has_password'] as bool,
      avatarUrl: json['avatar_url'] as String?,
    );
  }

  final String id;
  final String name;
  final String email;
  final String plan;
  final int storageUsed;
  final int storageLimit;
  final bool hasPassword;
  final String? avatarUrl;
}
