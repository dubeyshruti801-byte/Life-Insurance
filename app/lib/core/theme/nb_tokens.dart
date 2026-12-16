import 'package:flutter/material.dart';

/// Rounded Neubrutalism color, radius, border, and shadow tokens matching
/// Section 7 of the Life Insurance platform design system.
abstract final class NbColors {
  static const Color ink = Color(0xFF000000);
  static const Color paper = Color(0xFFEEF3FF);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color cobalt = Color(0xFF2B4EFF);
  static const Color marigold = Color(0xFFFFC229);
  static const Color mint = Color(0xFF2EE6A6);
  static const Color coral = Color(0xFFFF5C5C);
  static const Color lilac = Color(0xFFBBA6FF);
  static const Color mutedText = Color(0xFF3F4554);
  static const Color subtleSurface = Color(0xFFF6F8FF);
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
