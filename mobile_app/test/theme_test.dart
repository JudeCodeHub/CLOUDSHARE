import 'package:cloudshare/app/theme.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('light theme uses the brand colour and font', () {
    final theme = lightTheme();

    expect(theme.colorScheme.primary, AppColors.brand);
    expect(theme.textTheme.bodyMedium?.fontFamily, 'Urbanist');
  });
}
