import 'package:cloudshare/app/theme.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  test('light theme uses the brand colour and font', () {
    final theme = lightTheme();

    expect(theme.colorScheme.primary, AppColors.light.brand);
    expect(theme.textTheme.bodyMedium?.fontFamily, 'Urbanist');
  });

  test('dark theme uses neutral black and the darker green', () {
    final theme = darkTheme();

    expect(theme.brightness, Brightness.dark);
    expect(theme.scaffoldBackgroundColor, AppColors.dark.background);
    expect(theme.colorScheme.primary, AppColors.dark.brand);
  });
}
