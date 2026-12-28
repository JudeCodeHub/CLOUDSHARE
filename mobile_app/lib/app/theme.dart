import 'package:material_ui/material_ui.dart';

// Colours from the approved design rules
abstract final class AppColors {
  static const background = Color(0xFFFFFFFF);
  static const card = Color(0xFFFFFFFF);
  static const sheet = Color(0xFFFFFFFF);
  static const fill = Color(0xFFF1F5F9);
  static const border = Color(0xFFE2E8F0);
  static const text = Color(0xFF0F172A);
  static const muted = Color(0xFF64748B);
  static const brand = Color(0xFF27C45E);
  static const brandSoft = Color(0xFFDCFCE7);
  static const onBrandSoft = Color(0xFF0F7A37);
  static const danger = Color(0xFFDC2626);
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
  bodySmall: TextStyle(
    fontSize: 12,
    fontWeight: FontWeight.w500,
    color: AppColors.muted,
  ),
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

ThemeData lightTheme() {
  const colors = ColorScheme.light(
    primary: AppColors.brand,
    onPrimary: Colors.white,
    primaryContainer: AppColors.brandSoft,
    onPrimaryContainer: AppColors.onBrandSoft,
    surface: AppColors.background,
    onSurface: AppColors.text,
    onSurfaceVariant: AppColors.muted,
    surfaceContainerHighest: AppColors.fill,
    outline: AppColors.border,
    outlineVariant: AppColors.border,
    error: AppColors.danger,
    onError: Colors.white,
  );
  const buttonSize = Size.fromHeight(50);
  final buttonShape = _rounded(AppRadius.control);

  return ThemeData(
    colorScheme: colors,
    fontFamily: 'Urbanist',
    textTheme: _textTheme.apply(
      bodyColor: AppColors.text,
      displayColor: AppColors.text,
    ),
    scaffoldBackgroundColor: AppColors.background,
    // No shadows anywhere; borders separate things
    appBarTheme: AppBarTheme(
      backgroundColor: AppColors.background,
      foregroundColor: AppColors.text,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: _textTheme.titleLarge!.copyWith(
        fontFamily: 'Urbanist',
        color: AppColors.text,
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
        foregroundColor: AppColors.text,
        side: const BorderSide(color: AppColors.border),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(foregroundColor: AppColors.onBrandSoft),
    ),
    inputDecorationTheme: InputDecorationThemeData(
      contentPadding: const EdgeInsets.all(14),
      hintStyle: const TextStyle(color: AppColors.muted),
      enabledBorder: _inputBorder(AppColors.border),
      focusedBorder: _inputBorder(AppColors.brand, 2),
      errorBorder: _inputBorder(AppColors.danger),
      focusedErrorBorder: _inputBorder(AppColors.danger, 2),
    ),
    cardTheme: CardThemeData(
      color: AppColors.card,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: _rounded(
        AppRadius.card,
        side: const BorderSide(color: AppColors.border),
      ),
    ),
    bottomSheetTheme: const BottomSheetThemeData(
      backgroundColor: AppColors.sheet,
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
      backgroundColor: AppColors.sheet,
      elevation: 0,
      shape: _rounded(AppRadius.card),
    ),
    floatingActionButtonTheme: FloatingActionButtonThemeData(
      backgroundColor: AppColors.brand,
      foregroundColor: Colors.white,
      elevation: 0,
      focusElevation: 0,
      hoverElevation: 0,
      highlightElevation: 0,
      shape: _rounded(18),
    ),
    dividerTheme: const DividerThemeData(color: AppColors.border, space: 1),
  );
}
