import 'package:flutter/material.dart';
import '../../core/theme/nb_tokens.dart';
import '../../core/utils/formatters.dart';

/// Pill status chip matching Section 7 color rules. Always displays text + color.
class NbChip extends StatelessWidget {
  final String status;
  final String? labelOverride;
  final Color? colorOverride;
  final IconData? icon;

  const NbChip({
    super.key,
    required this.status,
    this.labelOverride,
    this.colorOverride,
    this.icon,
  });

  static Color colorForStatus(String raw) {
    final s = raw.trim().toUpperCase();
    switch (s) {
      case 'IN_FORCE':
      case 'PAID':
      case 'APPROVED':
      case 'ISSUED':
      case 'ACTIVE':
      case 'COMPLETED':
      case 'FIRST_PREMIUM':
      case 'RENEWAL':
      case 'REVIVAL':
      case 'NONE':
      case 'ON_TIME':
      case 'DISBURSED':
        return NbColors.mint;
      case 'LAPSED':
      case 'PAST_GRACE':
      case 'DECLINED':
      case 'REJECTED':
      case 'REVERSAL':
      case 'OVERDUE':
      case 'EARLY':
      case 'FAILED':
        return NbColors.coral;
      case 'PAID_UP':
        return NbColors.lilac;
      case 'PENDING':
      case 'REQUESTED':
      case 'REGISTERED':
      case 'SUBMITTED':
      case 'IN_GRACE':
      case 'AWAITING_FIRST_RECEIPT':
      case 'DUE':
      case 'UNPAID':
      case 'PARTIAL':
        return NbColors.marigold;
      case 'SURRENDERED':
      case 'FORECLOSED':
      case 'MATURED':
      case 'DEATHCLAIMED':
      case 'DEATH_CLAIMED':
      case 'CLOSED':
      case 'REVERSED':
      case 'DRAFT':
      default:
        return NbColors.surface;
    }
  }

  @override
  Widget build(BuildContext context) {
    final bg = colorOverride ?? colorForStatus(status);
    final label = labelOverride ?? NbFormatters.humanizeEnum(status);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: NbRadii.pillRadius,
        border: Border.all(color: NbColors.ink, width: 2.5),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 13, color: NbColors.ink),
            const SizedBox(width: 5),
          ],
          Flexible(
            child: Text(
              label,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: NbColors.ink,
                    fontWeight: FontWeight.w800,
                    fontSize: 12,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}
