import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../core/theme/nb_tokens.dart';
import '../../core/utils/formatters.dart';
import 'nb_card.dart';
import 'nb_chip.dart';

class NbTimelineItem {
  final String? fromStatus;
  final String toStatus;
  final String reason;
  final String businessDate;
  final String? changedAt;
  final String userName;

  const NbTimelineItem({
    this.fromStatus,
    required this.toStatus,
    required this.reason,
    required this.businessDate,
    this.changedAt,
    required this.userName,
  });

  factory NbTimelineItem.fromJson(Map<String, dynamic> json) {
    return NbTimelineItem(
      fromStatus: json['fromStatus']?.toString(),
      toStatus: json['toStatus']?.toString() ?? '',
      reason: json['reason']?.toString() ?? '',
      businessDate: json['businessDate']?.toString() ?? '',
      changedAt: json['changedAt']?.toString(),
      userName: json['userName']?.toString() ?? 'System',
    );
  }
}

/// Animated vertical status history timeline (FR-16).
class NbTimeline extends StatelessWidget {
  final List<NbTimelineItem> items;

  const NbTimeline({super.key, required this.items});

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    return ListView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: items.length,
      itemBuilder: (context, index) {
        final item = items[index];
        final isLast = index == items.length - 1;
        final dotColor = NbChip.colorForStatus(item.toStatus);

        final row = IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SizedBox(
                width: 28,
                child: Column(
                  children: [
                    Container(
                      width: 20,
                      height: 20,
                      decoration: BoxDecoration(
                        color: dotColor,
                        shape: BoxShape.circle,
                        border: Border.all(color: NbColors.ink, width: 3),
                      ),
                    ),
                    if (!isLast)
                      Expanded(
                        child: Container(
                          width: 3,
                          color: NbColors.ink,
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Padding(
                  padding: EdgeInsets.only(bottom: isLast ? 0 : 14),
                  child: NbCard(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Wrap(
                          spacing: 8,
                          runSpacing: 6,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            if (item.fromStatus != null &&
                                item.fromStatus!.isNotEmpty) ...[
                              NbChip(status: item.fromStatus!),
                              const Text(
                                '→',
                                style: TextStyle(fontWeight: FontWeight.w800),
                              ),
                            ],
                            NbChip(status: item.toStatus),
                          ],
                        ),
                        const SizedBox(height: 8),
                        if (item.reason.isNotEmpty)
                          Text(
                            item.reason,
                            style: Theme.of(context).textTheme.bodyMedium,
                          ),
                        const SizedBox(height: 6),
                        Text(
                          '${NbFormatters.dateLabel(item.businessDate)} · By ${item.userName}',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        );

        if (reduceMotion) return row;
        return row
            .animate(delay: (index * 45).ms)
            .fadeIn(duration: 200.ms)
            .slideX(begin: 0.04, end: 0, duration: 200.ms);
      },
    );
  }
}
