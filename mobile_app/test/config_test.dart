import 'package:cloudshare/core/config.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('the server address is a full web address', () {
    final url = Uri.parse(AppConfig.apiUrl);

    expect(url.scheme, anyOf('http', 'https'));
    expect(url.host, isNotEmpty);
  });
}
