import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/theme/nb_theme.dart';
import '../../core/theme/nb_tokens.dart';
import 'nb_card.dart';

class NbBreakdownStep {
  final String? ruleCode;
  final String label;
  final String value;
  final String? detail;

  const NbBreakdownStep({
    this.ruleCode,
    required this.label,
    required this.value,
    this.detail,
  });
}

/// "Show your working" expandable card displaying BR rule codes and API steps.
class NbBreakdown extends StatefulWidget {
  final String title;
  final String? subtitle;
  final List<NbBreakdownStep> steps;
  final bool initiallyExpanded;

  const NbBreakdown({
    super.key,
    this.title = 'Show your working',
    this.subtitle,
    required this.steps,
    this.initiallyExpanded = false,
  });

  @override
  State<NbBreakdown> createState() => _NbBreakdownState();
}

class _NbBreakdownState extends State<NbBreakdown> {
  late bool _expanded = widget.initiallyExpanded;

  @override
  Widget build(BuildContext context) {
    if (widget.steps.isEmpty) return const SizedBox.shrink();

    return NbCard(
      color: NbColors.subtleSurface,
      padding: EdgeInsets.zero,
      child: Column(
        children: [
          InkWell(
            borderRadius: NbRadii.cardRadius,
            onTap: () => setState(() => _expanded = !_expanded),
            child: ConstrainedBox(
              constraints: const BoxConstraints(minHeight: NbSpacing.minTouch),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 12,
                ),
                child: Row(
                  children: [
                    const Icon(
                      LucideIcons.calculator,
                      size: 18,
                      color: NbColors.cobalt,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            widget.title,
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          if (widget.subtitle != null)
                            Text(
                              widget.subtitle!,
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                        ],
                      ),
                    ),
                    Icon(
                      _expanded
                          ? LucideIcons.chevronUp
                          : LucideIcons.chevronDown,
                      size: 18,
                      color: NbColors.ink,
                    ),
                  ],
                ),
              ),
            ),
          ),
          if (_expanded) ...[
            const Divider(height: 1),
            Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                children: widget.steps.map((step) {
                  return Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (step.ruleCode != null &&
                            step.ruleCode!.isNotEmpty) ...[
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: NbColors.lilac,
                              borderRadius: NbRadii.pillRadius,
                              border: Border.all(
                                color: NbColors.ink,
                                width: 2,
                              ),
                            ),
                            child: Text(
                              step.ruleCode!,
                              style: const TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                                color: NbColors.ink,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                        ],
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                step.label,
                                style: Theme.of(context)
                                    .textTheme
                                    .bodyMedium
                                    ?.copyWith(fontWeight: FontWeight.w700),
                              ),
                              if (step.detail != null &&
                                  step.detail!.isNotEmpty)
                                Text(
                                  step.detail!,
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        Flexible(
                          child: Text(
                            step.value,
                            textAlign: TextAlign.right,
                            style: nbTabularStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ],
                    ),
                  );
                }).toList(),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
