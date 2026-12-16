import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/theme/nb_theme.dart';
import '../../core/theme/nb_tokens.dart';
import '../../core/utils/formatters.dart';
import 'nb_card.dart';

/// KPI stat card with Bricolage Grotesque tabular hero figure and count-up motion.
class NbStatCard extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color accentColor;
  final String? subtitle;
  final VoidCallback? onTap;

  const NbStatCard({
    super.key,
    required this.label,
    required this.value,
    required this.icon,
    this.accentColor = NbColors.surface,
    this.subtitle,
    this.onTap,
  });

  Widget _buildHeroValue(bool reduceMotion) {
    final style = nbHeroNumberStyle(fontSize: 22);
    if (reduceMotion) {
      return Text(value, style: style);
    }

    final inrMatch = RegExp(r'^₹([\d,]+)(\.\d{1,2})?$').firstMatch(value.trim());
    if (inrMatch != null) {
      final raw = value.trim().substring(1).replaceAll(',', '');
      final target = double.tryParse(raw);
      if (target != null && target > 0) {
        final hasDecimals = inrMatch.group(2) != null;
        return TweenAnimationBuilder<double>(
          tween: Tween<double>(begin: 0, end: target),
          duration: const Duration(milliseconds: 340),
          curve: Curves.easeOutCubic,
          builder: (_, v, _) => Text(
            hasDecimals ? NbFormatters.inr(v) : NbFormatters.inrCompact(v.round()),
            style: style,
          ),
        );
      }
    }

    if (RegExp(r'^\d+$').hasMatch(value.trim())) {
      final target = int.tryParse(value.trim());
      if (target != null && target > 0) {
        return TweenAnimationBuilder<double>(
          tween: Tween<double>(begin: 0, end: target.toDouble()),
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOutCubic,
          builder: (_, v, _) => Text('${v.round()}', style: style),
        );
      }
    }

    return Text(value, style: style);
  }

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final card = NbCard(
      color: accentColor,
      onTap: onTap,
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: NbColors.surface,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: NbColors.ink, width: 2.5),
                ),
                child: Icon(icon, size: 18, color: NbColors.ink),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  label,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: NbColors.ink,
                        fontWeight: FontWeight.w700,
                      ),
                ),
              ),
              if (onTap != null) ...[
                const SizedBox(width: 4),
                const Icon(
                  LucideIcons.arrowUpRight,
                  size: 16,
                  color: NbColors.ink,
                ),
              ],
            ],
          ),
          const SizedBox(height: 12),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: _buildHeroValue(reduceMotion),
          ),
          if (subtitle != null && subtitle!.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              subtitle!,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: NbColors.ink.withValues(alpha: 0.78),
                    fontWeight: FontWeight.w600,
                  ),
            ),
          ],
        ],
      ),
    );

    if (reduceMotion) return card;
    return card
        .animate()
        .fadeIn(duration: 240.ms, curve: Curves.easeOutCubic)
        .slideY(begin: 0.04, end: 0, duration: 240.ms, curve: Curves.easeOutCubic);
  }
}
