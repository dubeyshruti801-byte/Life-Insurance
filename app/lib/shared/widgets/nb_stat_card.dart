import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../core/theme/nb_theme.dart';
import '../../core/theme/nb_tokens.dart';
import 'nb_card.dart';

/// KPI stat card with Bricolage Grotesque tabular hero figure.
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
            ],
          ),
          const SizedBox(height: 12),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(value, style: nbHeroNumberStyle(fontSize: 22)),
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
        .fadeIn(duration: 200.ms)
        .slideY(begin: 0.04, end: 0, duration: 200.ms);
  }
}
