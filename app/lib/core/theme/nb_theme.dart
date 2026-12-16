import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'nb_tokens.dart';

/// Builds the Material 3 ThemeData dressed in Rounded Neubrutalism tokens.
ThemeData buildNbTheme() {
  final baseFontFamily = GoogleFonts.figtree().fontFamily;
  final baseText = ThemeData.light().textTheme.apply(
        fontFamily: baseFontFamily,
        bodyColor: NbColors.ink,
        displayColor: NbColors.ink,
      );

  final displayStyle = GoogleFonts.bricolageGrotesque(
    color: NbColors.ink,
    fontWeight: FontWeight.w800,
    letterSpacing: -0.5,
  );

  final tabularBody = GoogleFonts.figtree(
    color: NbColors.ink,
    fontWeight: FontWeight.w500,
  );

  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.light,
    scaffoldBackgroundColor: NbColors.paper,
    colorScheme: const ColorScheme.light(
      primary: NbColors.cobalt,
      onPrimary: NbColors.surface,
      secondary: NbColors.marigold,
      onSecondary: NbColors.ink,
      tertiary: NbColors.mint,
      onTertiary: NbColors.ink,
      error: NbColors.dangerText,
      onError: NbColors.surface,
      surface: NbColors.surface,
      onSurface: NbColors.ink,
      outline: NbColors.ink,
    ),
    textTheme: baseText.copyWith(
      displayLarge: displayStyle.copyWith(fontSize: 34, height: 1.1),
      displayMedium: displayStyle.copyWith(fontSize: 28, height: 1.15),
      headlineLarge: displayStyle.copyWith(fontSize: 24, height: 1.2),
      headlineMedium: displayStyle.copyWith(fontSize: 20, height: 1.25),
      titleLarge: displayStyle.copyWith(
        fontSize: 18,
        fontWeight: FontWeight.w700,
      ),
      titleMedium: GoogleFonts.figtree(
        color: NbColors.ink,
        fontSize: 16,
        fontWeight: FontWeight.w700,
      ),
      bodyLarge: tabularBody.copyWith(fontSize: 15, height: 1.45),
      bodyMedium: tabularBody.copyWith(fontSize: 14, height: 1.4),
      bodySmall: tabularBody.copyWith(
        fontSize: 12.5,
        color: NbColors.mutedText,
        height: 1.35,
      ),
      labelLarge: GoogleFonts.figtree(
        color: NbColors.ink,
        fontSize: 15,
        fontWeight: FontWeight.w700,
      ),
    ),
    appBarTheme: AppBarTheme(
      backgroundColor: NbColors.paper,
      foregroundColor: NbColors.ink,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: displayStyle.copyWith(fontSize: 20),
    ),
    dividerTheme: const DividerThemeData(
      color: NbColors.ink,
      thickness: 2,
      space: 24,
    ),
    snackBarTheme: SnackBarThemeData(
      backgroundColor: NbColors.ink,
      contentTextStyle: GoogleFonts.figtree(
        color: NbColors.surface,
        fontWeight: FontWeight.w600,
      ),
      shape: RoundedRectangleBorder(
        borderRadius: NbRadii.controlRadius,
        side: const BorderSide(color: NbColors.ink, width: 2),
      ),
      behavior: SnackBarBehavior.floating,
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: NbColors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: NbRadii.cardRadius,
        side: const BorderSide(
          color: NbColors.ink,
          width: NbSpacing.borderWidth,
        ),
      ),
    ),
  );
}

TextStyle nbHeroNumberStyle({double fontSize = 26, Color color = NbColors.ink}) {
  return GoogleFonts.bricolageGrotesque(
    fontSize: fontSize,
    fontWeight: FontWeight.w800,
    color: color,
    fontFeatures: const [FontFeature.tabularFigures()],
    height: 1.1,
  );
}

TextStyle nbTabularStyle({
  double fontSize = 14,
  FontWeight fontWeight = FontWeight.w600,
  Color color = NbColors.ink,
}) {
  return GoogleFonts.figtree(
    fontSize: fontSize,
    fontWeight: fontWeight,
    color: color,
    fontFeatures: const [FontFeature.tabularFigures()],
  );
}
