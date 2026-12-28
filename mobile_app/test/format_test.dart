import 'package:cloudshare/core/format.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('writes sizes the way people read them', () {
    expect(formatSize(0), '0 B');
    expect(formatSize(1023), '1023 B');
    expect(formatSize(1024), '1 KB');
    expect(formatSize(880640), '860 KB');
    expect(formatSize(2516582), '2.4 MB');
    expect(formatSize(48 * 1024 * 1024), '48 MB');
    expect(formatSize(1073741824), '1 GB');
    // Just under 1 MB
    expect(formatSize(1048500), '1 MB');
  });

  test('writes dates relative to today', () {
    final now = DateTime(2026, 12, 28, 9);
    String on(DateTime date) => formatDate(date, now: now);

    expect(on(DateTime(2026, 12, 28, 0, 1)), 'Today');
    expect(on(DateTime(2026, 12, 27, 23, 59)), 'Yesterday');
    expect(on(DateTime(2026, 12, 12)), '12 Dec');
    expect(on(DateTime(2025, 12, 30)), '30 Dec 2025');
  });
}
