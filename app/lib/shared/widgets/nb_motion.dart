import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';

/// Staggered Neubrutalist entrance animation (fade + subtle slide + gentle pop).
/// Automatically bypassed when the user or test environment disables animations.
class NbAnimateEntry extends StatelessWidget {
  final Widget child;
  final int index;
  final Duration duration;
  final double slideOffsetY;

  const NbAnimateEntry({
    super.key,
    required this.child,
    this.index = 0,
    this.duration = const Duration(milliseconds: 240),
    this.slideOffsetY = 0.04,
  });

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.disableAnimationsOf(context)) return child;
    final delayMs = (index * 45).clamp(0, 270);
    return child
        .animate(delay: Duration(milliseconds: delayMs))
        .fadeIn(duration: duration, curve: Curves.easeOutCubic)
        .slideY(
          begin: slideOffsetY,
          end: 0,
          duration: duration,
          curve: Curves.easeOutCubic,
        );
  }
}

/// Smooth Neubrutalist switcher for wizard steps, segments, and dynamic panels.
class NbAnimatedSwitch extends StatelessWidget {
  final Widget child;
  final Duration duration;

  const NbAnimatedSwitch({
    super.key,
    required this.child,
    this.duration = const Duration(milliseconds: 220),
  });

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.disableAnimationsOf(context)) return child;
    return AnimatedSwitcher(
      duration: duration,
      switchInCurve: Curves.easeOutCubic,
      switchOutCurve: Curves.easeInCubic,
      transitionBuilder: (node, animation) {
        final slide = Tween<Offset>(
          begin: const Offset(0, 0.03),
          end: Offset.zero,
        ).animate(animation);
        return FadeTransition(
          opacity: animation,
          child: SlideTransition(position: slide, child: node),
        );
      },
      child: child,
    );
  }
}
