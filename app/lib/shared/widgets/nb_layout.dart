import 'package:flutter/material.dart';
import '../../core/theme/nb_tokens.dart';

/// Constrains wide screens (768px / 1440px) cleanly while keeping 360px phones
/// full-width without horizontal scroll.
class NbResponsiveContainer extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;

  const NbResponsiveContainer({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.symmetric(
      horizontal: NbSpacing.md,
      vertical: NbSpacing.md,
    ),
  });

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 1120),
        child: Padding(padding: padding, child: child),
      ),
    );
  }
}

/// 2-column responsive grid on >=680px screens, single-column stack on 360px phones.
class NbResponsiveGrid extends StatelessWidget {
  final List<Widget> children;
  final double spacing;

  const NbResponsiveGrid({
    super.key,
    required this.children,
    this.spacing = 12,
  });

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        final cols = width >= 960 ? 3 : (width >= 600 ? 2 : 1);
        if (cols == 1) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (int i = 0; i < children.length; i++) ...[
                children[i],
                if (i < children.length - 1) SizedBox(height: spacing),
              ],
            ],
          );
        }
        final itemWidth = (width - spacing * (cols - 1)) / cols;
        return Wrap(
          spacing: spacing,
          runSpacing: spacing,
          children: children
              .map((c) => SizedBox(width: itemWidth, child: c))
              .toList(),
        );
      },
    );
  }
}
