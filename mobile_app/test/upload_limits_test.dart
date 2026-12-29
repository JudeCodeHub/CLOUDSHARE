import 'package:cloudshare/features/auth/user.dart';
import 'package:cloudshare/features/drive/upload_limits.dart';
import 'package:flutter_test/flutter_test.dart';

User _user(String plan, {int used = 0}) => User(
  id: 'a1',
  name: 'Sam',
  email: 'sam@example.com',
  plan: plan,
  storageUsed: used,
  storageLimit: 1024 * 1024 * 1024,
  hasPassword: true,
);

void main() {
  const big = (name: 'a.mp4', path: '/a.mp4', size: 200 * 1024 * 1024);

  test('knows the biggest file of each plan', () {
    expect(checkLimits(big, _user('free')), 'Too big for your plan (100 MB)');
    expect(checkLimits(big, _user('standard')), isNull);
  });

  test('knows how much space is left', () {
    expect(
      checkLimits(big, _user('pro', used: 1000 * 1024 * 1024)),
      'Not enough storage space (24 MB free)',
    );
  });
}
