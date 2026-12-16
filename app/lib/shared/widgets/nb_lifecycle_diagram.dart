import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/theme/nb_tokens.dart';
import 'nb_card.dart';
import 'nb_chip.dart';

class NbFlowStep {
  final String title;
  final String? subtitle;
  final IconData? icon;
  final Color color;
  final bool active;
  final bool completed;
  final VoidCallback? onTap;

  const NbFlowStep({
    required this.title,
    this.subtitle,
    this.icon,
    this.color = NbColors.subtleSurface,
    this.active = false,
    this.completed = false,
    this.onTap,
  });
}

/// Horizontal/wrapped step flowchart with rounded Neubrutalist nodes and arrows.
class NbStepFlowDiagram extends StatelessWidget {
  final String title;
  final String? subtitle;
  final List<NbFlowStep> steps;
  final Color cardColor;

  const NbStepFlowDiagram({
    super.key,
    required this.title,
    this.subtitle,
    required this.steps,
    this.cardColor = NbColors.surface,
  });

  @override
  Widget build(BuildContext context) {
    if (steps.isEmpty) return const SizedBox.shrink();

    return NbCard(
      color: cardColor,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(title, style: Theme.of(context).textTheme.titleLarge),
          if (subtitle != null && subtitle!.isNotEmpty) ...[
            const SizedBox(height: 2),
            Text(subtitle!, style: Theme.of(context).textTheme.bodySmall),
          ],
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 10,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              for (int i = 0; i < steps.length; i++) ...[
                _FlowNode(step: steps[i], index: i),
                if (i < steps.length - 1)
                  const Icon(
                    LucideIcons.arrowRight,
                    size: 16,
                    color: NbColors.ink,
                  ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}

class _FlowNode extends StatelessWidget {
  final NbFlowStep step;
  final int index;

  const _FlowNode({required this.step, required this.index});

  @override
  Widget build(BuildContext context) {
    final fill = step.active
        ? NbColors.marigold
        : (step.completed ? NbColors.mint : step.color);

    final box = Container(
      constraints: const BoxConstraints(minWidth: 104, maxWidth: 170),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        color: fill,
        borderRadius: NbRadii.controlRadius,
        border: Border.all(
          color: NbColors.ink,
          width: step.active ? 3.2 : 2.2,
        ),
        boxShadow: step.active
            ? const [NbShadows.compact]
            : const [NbShadows.pressed],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (step.icon != null) ...[
            Icon(step.icon, size: 15, color: NbColors.ink),
            const SizedBox(width: 6),
          ],
          Flexible(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  step.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: step.active ? FontWeight.w900 : FontWeight.w800,
                    color: NbColors.ink,
                  ),
                ),
                if (step.subtitle != null && step.subtitle!.isNotEmpty)
                  Text(
                    step.subtitle!,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w600,
                      color: NbColors.mutedText,
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );

    if (step.onTap == null) return box;
    return InkWell(
      onTap: step.onTap,
      borderRadius: NbRadii.controlRadius,
      child: box,
    );
  }
}

/// Interactive BRD Policy Lifecycle Flowchart showing core state branches:
/// IN_FORCE → GRACE → LAPSED / PAID_UP → REVIVAL / LOAN / SURRENDER / MATURED / CLAIM.
class NbLifecycleFlowDiagram extends StatelessWidget {
  final String? currentStatus;
  final String title;
  final String? subtitle;

  const NbLifecycleFlowDiagram({
    super.key,
    this.currentStatus,
    this.title = 'Policy lifecycle diagram',
    this.subtitle,
  });

  bool _is(String target) {
    return (currentStatus ?? '').trim().toUpperCase() == target;
  }

  @override
  Widget build(BuildContext context) {
    final normalized = (currentStatus ?? '').trim().toUpperCase();

    return NbCard(
      color: NbColors.creamAlt,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: Theme.of(context).textTheme.titleLarge),
                    if (subtitle != null && subtitle!.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        subtitle!,
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ],
                ),
              ),
              if (normalized.isNotEmpty) NbChip(status: normalized),
            ],
          ),
          const SizedBox(height: 12),
          // Primary path
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: NbColors.surface,
              borderRadius: NbRadii.controlRadius,
              border: Border.all(color: NbColors.ink, width: 2.2),
            ),
            child: Wrap(
              spacing: 6,
              runSpacing: 8,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                const _StagePill(
                  label: 'Issued',
                  caption: 'First paid',
                  color: NbColors.sky,
                ),
                const Icon(LucideIcons.arrowRight, size: 15, color: NbColors.ink),
                _StagePill(
                  label: 'IN FORCE',
                  caption: 'Full cover',
                  color: NbColors.mint,
                  active: _is('IN_FORCE'),
                ),
                const Icon(LucideIcons.arrowRight, size: 15, color: NbColors.ink),
                _StagePill(
                  label: 'Grace Window',
                  caption: '15d / 30d',
                  color: NbColors.marigold,
                  active: _is('IN_GRACE'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          // Continuation & Settlement branches
          LayoutBuilder(
            builder: (context, c) {
              final twoCol = c.maxWidth >= 520;
              final graceBranches = _BranchBox(
                heading: 'If unpaid past grace',
                color: NbColors.peach,
                children: [
                  _StagePill(
                    label: 'LAPSED',
                    caption: '< 3 yrs · Revivable 2 yrs',
                    color: NbColors.coral,
                    active: _is('LAPSED'),
                  ),
                  _StagePill(
                    label: 'PAID-UP',
                    caption: '3+ yrs paid',
                    color: NbColors.lilac,
                    active: _is('PAID_UP'),
                  ),
                ],
              );
              final terminalBranches = _BranchBox(
                heading: 'Benefits & Settlements',
                color: NbColors.softCobalt,
                children: [
                  _StagePill(
                    label: 'MATURED',
                    caption: 'SA + Bonuses',
                    color: NbColors.sage,
                    active: _is('MATURED'),
                  ),
                  _StagePill(
                    label: 'SURRENDERED',
                    caption: 'max(GSV, SSV) - loan',
                    color: NbColors.aqua,
                    active: _is('SURRENDERED'),
                  ),
                  _StagePill(
                    label: 'FORECLOSED',
                    caption: 'Loan >= SV',
                    color: NbColors.lemon,
                    active: _is('FORECLOSED'),
                  ),
                  _StagePill(
                    label: 'DEATH CLAIMED',
                    caption: 'Nominee split',
                    color: NbColors.blush,
                    active: _is('DEATHCLAIMED') || _is('DEATH_CLAIMED'),
                  ),
                ],
              );

              if (twoCol) {
                return Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(child: graceBranches),
                    const SizedBox(width: 10),
                    Expanded(flex: 2, child: terminalBranches),
                  ],
                );
              }
              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  graceBranches,
                  const SizedBox(height: 8),
                  terminalBranches,
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}

class _BranchBox extends StatelessWidget {
  final String heading;
  final Color color;
  final List<Widget> children;

  const _BranchBox({
    required this.heading,
    required this.color,
    required this.children,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: color,
        borderRadius: NbRadii.controlRadius,
        border: Border.all(color: NbColors.ink, width: 2.2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            heading,
            style: const TextStyle(
              fontSize: 11.5,
              fontWeight: FontWeight.w800,
              color: NbColors.ink,
            ),
          ),
          const SizedBox(height: 8),
          Wrap(spacing: 8, runSpacing: 8, children: children),
        ],
      ),
    );
  }
}

class _StagePill extends StatelessWidget {
  final String label;
  final String caption;
  final Color color;
  final bool active;

  const _StagePill({
    required this.label,
    required this.caption,
    required this.color,
    this.active = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: color,
        borderRadius: NbRadii.controlRadius,
        border: Border.all(color: NbColors.ink, width: active ? 3.2 : 2),
        boxShadow: active ? const [NbShadows.compact] : null,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (active) ...[
                const Icon(
                  LucideIcons.circleDot,
                  size: 12,
                  color: NbColors.ink,
                ),
                const SizedBox(width: 4),
              ],
              Text(
                label,
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: active ? FontWeight.w900 : FontWeight.w800,
                  color: NbColors.ink,
                ),
              ),
            ],
          ),
          Text(
            caption,
            style: const TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w600,
              color: NbColors.ink,
            ),
          ),
        ],
      ),
    );
  }
}
