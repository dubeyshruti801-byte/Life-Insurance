import 'package:flutter/material.dart';
import '../../core/theme/nb_tokens.dart';

enum NbButtonVariant { primary, secondary, accent, mint, danger }

/// Rounded Neubrutalist button with 16px radius, 3px ink border, hard shadow,
/// >= 48px touch target, and tactile press offset.
class NbButton extends StatefulWidget {
  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final NbButtonVariant variant;
  final bool loading;
  final bool fullWidth;
  final bool compact;

  const NbButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.icon,
    this.variant = NbButtonVariant.primary,
    this.loading = false,
    this.fullWidth = true,
    this.compact = false,
  });

  @override
  State<NbButton> createState() => _NbButtonState();
}

class _NbButtonState extends State<NbButton> {
  bool _pressed = false;
  bool _hovered = false;

  Color get _bgColor {
    switch (widget.variant) {
      case NbButtonVariant.primary:
        return NbColors.cobalt;
      case NbButtonVariant.secondary:
        return NbColors.surface;
      case NbButtonVariant.accent:
        return NbColors.marigold;
      case NbButtonVariant.mint:
        return NbColors.mint;
      case NbButtonVariant.danger:
        return NbColors.coral;
    }
  }

  Color get _fgColor {
    switch (widget.variant) {
      case NbButtonVariant.primary:
        return NbColors.surface;
      case NbButtonVariant.secondary:
      case NbButtonVariant.accent:
      case NbButtonVariant.mint:
      case NbButtonVariant.danger:
        return NbColors.ink;
    }
  }

  @override
  Widget build(BuildContext context) {
    final enabled = widget.onPressed != null && !widget.loading;
    final shadow = !enabled
        ? NbShadows.pressed
        : (_pressed
            ? NbShadows.pressed
            : (_hovered ? NbShadows.elevated : NbShadows.resting));
    final offset = !enabled
        ? Offset.zero
        : (_pressed
            ? const Offset(4, 4)
            : (_hovered ? const Offset(-2, -2) : Offset.zero));

    final child = AnimatedContainer(
      duration: const Duration(milliseconds: 120),
      curve: Curves.easeOut,
      constraints: BoxConstraints(
        minHeight: NbSpacing.minTouch,
        minWidth: widget.fullWidth ? double.infinity : 48,
      ),
      transform: Matrix4.translationValues(offset.dx, offset.dy, 0),
      padding: EdgeInsets.symmetric(
        horizontal: widget.compact ? 14 : 20,
        vertical: widget.compact ? 10 : 12,
      ),
      decoration: BoxDecoration(
        color: enabled ? _bgColor : _bgColor.withValues(alpha: 0.55),
        borderRadius: NbRadii.controlRadius,
        border: Border.all(
          color: NbColors.ink,
          width: NbSpacing.borderWidth,
        ),
        boxShadow: [shadow],
      ),
      child: Row(
        mainAxisSize: widget.fullWidth ? MainAxisSize.max : MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          if (widget.loading) ...[
            SizedBox(
              width: 18,
              height: 18,
              child: CircularProgressIndicator(
                strokeWidth: 2.5,
                valueColor: AlwaysStoppedAnimation<Color>(_fgColor),
              ),
            ),
            const SizedBox(width: 10),
          ] else if (widget.icon != null) ...[
            Icon(widget.icon, size: 18, color: _fgColor),
            const SizedBox(width: 8),
          ],
          Flexible(
            child: Text(
              widget.label,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelLarge?.copyWith(
                    color: _fgColor,
                    fontWeight: FontWeight.w700,
                  ),
            ),
          ),
        ],
      ),
    );

    return MouseRegion(
      cursor: enabled ? SystemMouseCursors.click : SystemMouseCursors.basic,
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: enabled ? (_) => setState(() => _pressed = true) : null,
        onTapCancel: () => setState(() => _pressed = false),
        onTapUp: (_) => setState(() => _pressed = false),
        onTap: enabled ? widget.onPressed : null,
        child: child,
      ),
    );
  }
}
