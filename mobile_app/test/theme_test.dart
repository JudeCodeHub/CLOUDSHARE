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

  test('keeps text readable and bars visible', () {
    double contrast(Color a, Color b) {
      final first = a.computeLuminance() + 0.05;
      final second = b.computeLuminance() + 0.05;
      return first > second ? first / second : second / first;
    }

    for (final theme in [lightTheme(), darkTheme()]) {
      final colors = theme.colorScheme;
      expect(contrast(colors.onPrimary, colors.primary), greaterThan(4.5));
      expect(
        theme.progressIndicatorTheme.linearTrackColor,
        isNot(colors.primary),
      );
    }
    final dark = darkTheme().colorScheme;
    expect(contrast(dark.error, dark.surface), greaterThan(4.5));
  });
}
