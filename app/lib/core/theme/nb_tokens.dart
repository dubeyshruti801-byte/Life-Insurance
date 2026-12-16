import 'package:flutter/material.dart';

/// Rounded Neubrutalism color, radius, border, and shadow tokens
/// built on a warm cream background paired with 12+ harmonious light colors.
abstract final class NbColors {
  static const Color ink = Color(0xFF000000);

  // Cream backgrounds & neutral card surfaces
  static const Color paper = Color(0xFFFFF8EB); // Warm cream paper
  static const Color creamAlt = Color(0xFFFEF0D1); // Toasted oat cream
  static const Color subtleSurface = Color(0xFFFFFCF5); // Soft ivory cream
  static const Color surface = Color(0xFFFFFFFF); // Crisp milk white

  // Primary CTA action + high-contrast text accents
  static const Color cobalt = Color(0xFF2B4EFF);
  static const Color mutedText = Color(0xFF3F4554);
  static const Color dangerText = Color(0xFFC81E1E);

  // 11+ distinct light pastel neubrutalist UI colors
  static const Color marigold = Color(0xFFFFD86B); // Pastel buttercup yellow
  static const Color mint = Color(0xFF8CF2C4); // Light pastel mint
  static const Color coral = Color(0xFFFF9CA3); // Light rose coral
  static const Color lilac = Color(0xFFD8C6FF); // Light pastel lavender
  static const Color sky = Color(0xFFBAE6FD); // Light powder sky blue
  static const Color peach = Color(0xFFFFD6BA); // Light warm peach
  static const Color lemon = Color(0xFFFFF4A8); // Light pastel lemon
  static const Color blush = Color(0xFFFFD3E6); // Light cotton rose pink
  static const Color sage = Color(0xFFD4F6C3); // Light meadow sage
  static const Color aqua = Color(0xFFB5F2EC); // Light seafoam aqua
  static const Color apricot = Color(0xFFFFE5B8); // Light warm apricot
  static const Color softCobalt = Color(0xFFDCE4FF); // Light periwinkle blue
}

abstract final class NbSpacing {
  static const double xs = 6.0;
  static const double sm = 10.0;
  static const double md = 16.0;
  static const double lg = 22.0;
  static const double xl = 32.0;
  static const double minTouch = 48.0;
  static const double borderWidth = 3.0;
}

abstract final class NbRadii {
  static const double card = 24.0;
  static const double control = 16.0;
  static const double pill = 999.0;

  static final BorderRadius cardRadius = BorderRadius.circular(card);
  static final BorderRadius controlRadius = BorderRadius.circular(control);
  static final BorderRadius pillRadius = BorderRadius.circular(pill);
}

abstract final class NbShadows {
  static const BoxShadow resting = BoxShadow(
    color: NbColors.ink,
    offset: Offset(6, 6),
    blurRadius: 0,
  );

  static const BoxShadow elevated = BoxShadow(
    color: NbColors.ink,
    offset: Offset(8, 8),
    blurRadius: 0,
  );

  static const BoxShadow pressed = BoxShadow(
    color: NbColors.ink,
    offset: Offset(2, 2),
    blurRadius: 0,
  );

  static const BoxShadow compact = BoxShadow(
    color: NbColors.ink,
    offset: Offset(4, 4),
    blurRadius: 0,
  );
}
