import 'package:material_ui/material_ui.dart';

// Colours from the approved design rules, one set for each theme
class AppColors {
  const AppColors({
    required this.background,
    required this.card,
    required this.sheet,
    required this.fill,
    required this.border,
    required this.text,
    required this.muted,
    required this.brand,
    required this.brandSoft,
    required this.onBrandSoft,
    required this.danger,
  });

  static const light = AppColors(
    background: Color(0xFFFFFFFF),
    card: Color(0xFFFFFFFF),
    sheet: Color(0xFFFFFFFF),
    fill: Color(0xFFF1F5F9),
    border: Color(0xFFE2E8F0),
    text: Color(0xFF0F172A),
    muted: Color(0xFF64748B),
    // Deep enough for white text on buttons
    brand: Color(0xFF15803D),
    brandSoft: Color(0xFFDCFCE7),
    onBrandSoft: Color(0xFF0F7A37),
    danger: Color(0xFFDC2626),
  );

  static const dark = AppColors(
    background: Color(0xFF0A0A0A),
    card: Color(0xFF141414),
    sheet: Color(0xFF1A1A1A),
    fill: Color(0xFF232323),
    border: Color(0xFF2E2E2E),
    text: Color(0xFFF5F5F5),
    muted: Color(0xFFA3A3A3),
    brand: Color(0xFF178240),
    brandSoft: Color(0xFF1B3D29),
    onBrandSoft: Color(0xFF86EFAC),
    danger: Color(0xFFEF4444),
  );

  final Color background;
  final Color card;
  final Color sheet;
  final Color fill;
  final Color border;
  final Color text;
  final Color muted;
  final Color brand;
  final Color brandSoft;
  final Color onBrandSoft;
  final Color danger;
}

// Corner sizes
abstract final class AppRadius {
  static const control = 12.0;
  static const card = 16.0;
  static const sheet = 24.0;
}

const _textTheme = TextTheme(
  headlineMedium: TextStyle(fontSize: 28, fontWeight: FontWeight.w800),
  titleLarge: TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
  titleMedium: TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
  bodyLarge: TextStyle(fontSize: 15, fontWeight: FontWeight.w500),
  bodyMedium: TextStyle(fontSize: 15, fontWeight: FontWeight.w500),
  bodySmall: TextStyle(fontSize: 12, fontWeight: FontWeight.w500),
  labelLarge: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
);

RoundedRectangleBorder _rounded(double radius, {BorderSide? side}) {
  return RoundedRectangleBorder(
    borderRadius: BorderRadius.circular(radius),
    side: side ?? BorderSide.none,
  );
}

OutlineInputBorder _inputBorder(Color color, [double width = 1]) {
  return OutlineInputBorder(
    borderRadius: BorderRadius.circular(AppRadius.control),
    borderSide: BorderSide(color: color, width: width),
  );
}

ThemeData lightTheme() => _theme(AppColors.light, Brightness.light);

ThemeData darkTheme() => _theme(AppColors.dark, Brightness.dark);

ThemeData _theme(AppColors palette, Brightness brightness) {
  final colors = ColorScheme(
    brightness: brightness,
    secondary: palette.brand,
    onSecondary: Colors.white,
    primary: palette.brand,
    onPrimary: Colors.white,
    primaryContainer: palette.brandSoft,
    onPrimaryContainer: palette.onBrandSoft,
    surface: palette.background,
    onSurface: palette.text,
    onSurfaceVariant: palette.muted,
    surfaceContainerHighest: palette.fill,
    outline: palette.border,
    outlineVariant: palette.border,
    surfaceContainerLow: palette.card,
    surfaceContainer: palette.card,
    surfaceContainerHigh: palette.sheet,
    error: palette.danger,
    onError: Colors.white,
  );
  const buttonSize = Size.fromHeight(50);
  final buttonShape = _rounded(AppRadius.control);

  return ThemeData(
    colorScheme: colors,
    fontFamily: 'Urbanist',
    textTheme: _textTheme
        .apply(bodyColor: palette.text, displayColor: palette.text)
        .copyWith(
          bodySmall: _textTheme.bodySmall!.copyWith(
            fontFamily: 'Urbanist',
            color: palette.muted,
          ),
        ),
    scaffoldBackgroundColor: palette.background,
    // No shadows anywhere; borders separate things
    appBarTheme: AppBarTheme(
      backgroundColor: palette.background,
      foregroundColor: palette.text,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: _textTheme.titleLarge!.copyWith(
        fontFamily: 'Urbanist',
        color: palette.text,
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: buttonSize,
        shape: buttonShape,
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: buttonSize,
        shape: buttonShape,
        foregroundColor: palette.text,
        side: BorderSide(color: palette.border),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(foregroundColor: palette.onBrandSoft),
    ),
    inputDecorationTheme: InputDecorationThemeData(
      contentPadding: const EdgeInsets.all(14),
      hintStyle: TextStyle(color: palette.muted),
      enabledBorder: _inputBorder(palette.border),
      focusedBorder: _inputBorder(palette.brand, 2),
      errorBorder: _inputBorder(palette.danger),
      focusedErrorBorder: _inputBorder(palette.danger, 2),
    ),
    cardTheme: CardThemeData(
      color: palette.card,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: _rounded(AppRadius.card, side: BorderSide(color: palette.border)),
    ),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: palette.sheet,
      elevation: 0,
      modalElevation: 0,
      showDragHandle: true,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(AppRadius.sheet),
        ),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: palette.sheet,
      elevation: 0,
      shape: _rounded(AppRadius.card),
    ),
    floatingActionButtonTheme: FloatingActionButtonThemeData(
      backgroundColor: palette.brand,
      foregroundColor: Colors.white,
      elevation: 0,
      focusElevation: 0,
      hoverElevation: 0,
      highlightElevation: 0,
      shape: _rounded(18),
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      elevation: 0,
      shape: _rounded(AppRadius.control),
    ),
    navigationBarTheme: NavigationBarThemeData(
      height: 66,
      elevation: 0,
      backgroundColor: palette.card,
      indicatorColor: palette.brandSoft,
      iconTheme: WidgetStateProperty.resolveWith(
        (states) => IconThemeData(
          size: 21,
          color: states.contains(WidgetState.selected)
              ? palette.onBrandSoft
              : palette.muted,
        ),
      ),
      labelTextStyle: WidgetStateProperty.resolveWith(
        (states) => TextStyle(
          fontFamily: 'Urbanist',
          fontSize: 11,
          fontWeight: FontWeight.w700,
          color: states.contains(WidgetState.selected)
              ? palette.onBrandSoft
              : palette.muted,
        ),
      ),
    ),
    // Without this the empty part of a bar is as green as the filled part
    progressIndicatorTheme: ProgressIndicatorThemeData(
      linearTrackColor: palette.fill,
    ),
    dividerTheme: DividerThemeData(color: palette.border, space: 1),
  );
}
