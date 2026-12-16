import 'package:flutter/material.dart';
import '../../core/theme/nb_tokens.dart';

/// Rounded Neubrutalist card with 3px ink border, 24px radius, and 6px hard shadow.
class NbCard extends StatefulWidget {
  final Widget child;
  final Color color;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;
  final double radius;

  const NbCard({
    super.key,
    required this.child,
    this.color = NbColors.surface,
    this.padding = const EdgeInsets.all(NbSpacing.md),
    this.onTap,
    this.radius = NbRadii.card,
  });

  @override
  State<NbCard> createState() => _NbCardState();
}

class _NbCardState extends State<NbCard> {
  bool _pressed = false;
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    final shadow = _pressed
        ? NbShadows.pressed
        : (_hovered && widget.onTap != null
            ? NbShadows.elevated
            : NbShadows.resting);
    final offset = _pressed
        ? const Offset(4, 4)
        : (_hovered && widget.onTap != null
            ? const Offset(-2, -2)
            : Offset.zero);

    final box = AnimatedContainer(
      duration: const Duration(milliseconds: 140),
      curve: Curves.easeOut,
      transform: Matrix4.translationValues(offset.dx, offset.dy, 0),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(widget.radius),
        border: Border.all(
          color: NbColors.ink,
          width: NbSpacing.borderWidth,
        ),
        boxShadow: [shadow],
      ),
      child: Material(
        color: widget.color,
        borderRadius: BorderRadius.circular(
          (widget.radius - NbSpacing.borderWidth).clamp(0, widget.radius),
        ),
        clipBehavior: Clip.antiAlias,
        child: Padding(
          padding: widget.padding,
          child: widget.child,
        ),
      ),
    );

    if (widget.onTap == null) return box;

    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: (_) => setState(() => _pressed = true),
        onTapCancel: () => setState(() => _pressed = false),
        onTapUp: (_) => setState(() => _pressed = false),
        onTap: widget.onTap,
        child: box,
      ),
    );
  }
}
