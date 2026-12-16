import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../../auth/providers/auth_provider.dart';
import '../data/policy_models.dart';
import '../data/policy_repository.dart';

class PolicyDetailScreen extends ConsumerStatefulWidget {
  final int policyId;

  const PolicyDetailScreen({super.key, required this.policyId});

  @override
  ConsumerState<PolicyDetailScreen> createState() => _PolicyDetailScreenState();
}

class _PolicyDetailScreenState extends ConsumerState<PolicyDetailScreen> {
  PolicySummary? _policy;
  bool _loading = true;
  ApiException? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final p =
          await ref.read(policyRepositoryProvider).getPolicy(widget.policyId);
      if (!mounted) return;
      setState(() => _policy = p);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider).user;

    return Scaffold(
      appBar: AppBar(title: const Text('Policy details')),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _load,
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            child: NbResponsiveContainer(
              child: _loading
                  ? const NbSkeleton(count: 3)
                  : (_error != null
                      ? NbErrorState(
                          message: _error!.message,
                          isOffline: _error!.isOffline,
                          onRetry: _load,
                        )
                      : _buildBody(context, _policy!, isAgent: user?.isAgent == true)),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildBody(
    BuildContext context,
    PolicySummary p, {
    required bool isAgent,
  }) {
    final isTerm = p.plan.isTerm;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        NbCard(
          color: NbColors.surface,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      p.policyNumber,
                      style: nbHeroNumberStyle(fontSize: 24),
                    ),
                  ),
                  NbChip(status: p.status),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                '${p.plan.name} (${p.plan.planType})',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 12),
              NbResponsiveGrid(
                children: [
                  NbStatCard(
                    label: 'Sum assured',
                    value: NbFormatters.inrCompact(p.sumAssured),
                    icon: LucideIcons.shield,
                    accentColor: NbColors.paper,
                    subtitle: p.paidUpSumAssured != null
                        ? 'Paid-up: ${NbFormatters.inrCompact(p.paidUpSumAssured)}'
                        : null,
                  ),
                  NbStatCard(
                    label: 'Instalment',
                    value: NbFormatters.inr(p.installmentAmount),
                    icon: LucideIcons.indianRupee,
                    accentColor: NbColors.paper,
                    subtitle:
                        '${NbFormatters.humanizeEnum(p.paymentMode)} · ${p.yearsPaid} yrs paid',
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Text(
                'Commencement: ${NbFormatters.dateLabel(p.commencementDate)} · Maturity: ${NbFormatters.dateLabel(p.maturityDate)}',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              if (p.overdueCount > 0) ...[
                const SizedBox(height: 8),
                NbChip(
                  status: 'OVERDUE',
                  labelOverride: '${p.overdueCount} overdue instalment(s)',
                ),
              ],
              if (p.nextDue != null) ...[
                const SizedBox(height: 10),
                NbCard(
                  color: NbColors.marigold,
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Next instalment due',
                              style: TextStyle(fontWeight: FontWeight.w800),
                            ),
                            Text(NbFormatters.dateLabel(p.nextDue!.dueDate)),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        NbFormatters.inr(p.nextDue!.amount),
                        style: nbHeroNumberStyle(fontSize: 20),
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 14),
        NbCard(
          color: NbColors.surface,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      'Term progress',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    '${p.yearsPaid} / ${p.termYears} yrs',
                    style: nbTabularStyle(fontWeight: FontWeight.w800),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              ClipRRect(
                borderRadius: NbRadii.pillRadius,
                child: LinearProgressIndicator(
                  value: p.termYears > 0
                      ? (p.yearsPaid / p.termYears).clamp(0.0, 1.0)
                      : 0,
                  minHeight: 12,
                  backgroundColor: NbColors.paper,
                  valueColor: const AlwaysStoppedAnimation<Color>(NbColors.mint),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        NbLifecycleFlowDiagram(
          currentStatus: p.status,
          subtitle: 'Current policy state inside the underwriting & benefit lifecycle.',
        ),
        const SizedBox(height: 14),
        Text(
          'Policy actions',
          style: Theme.of(context).textTheme.titleLarge,
        ),
        const SizedBox(height: 10),
        NbResponsiveGrid(
          children: [
            NbButton(
              label: 'Instalment schedule',
              icon: LucideIcons.calendarDays,
              variant: NbButtonVariant.secondary,
              onPressed: () => context.push('/policies/${p.id}/schedule'),
            ),
            NbButton(
              label: 'Payment receipts',
              icon: LucideIcons.receiptText,
              variant: NbButtonVariant.secondary,
              onPressed: () => context.push('/policies/${p.id}/receipts'),
            ),
            NbButton(
              label: 'Status timeline',
              icon: LucideIcons.gitCommitHorizontal,
              variant: NbButtonVariant.secondary,
              onPressed: () => context.push('/policies/${p.id}/timeline'),
            ),
            if (p.status.toUpperCase() == 'LAPSED')
              NbButton(
                label: 'Revival quote & request',
                icon: LucideIcons.rotateCcw,
                variant: NbButtonVariant.accent,
                onPressed: () => context.push('/policies/${p.id}/revival'),
              )
            else
              NbButton(
                label: 'Revival status',
                icon: LucideIcons.rotateCcw,
                variant: NbButtonVariant.secondary,
                onPressed: () => context.push('/policies/${p.id}/revival'),
              ),
            NbButton(
              label: isTerm ? 'Maturity (N/A Term)' : 'Maturity & bonus',
              icon: LucideIcons.trendingUp,
              variant: NbButtonVariant.secondary,
              onPressed: () => context.push('/policies/${p.id}/maturity'),
            ),
            NbButton(
              label: 'Surrender value',
              icon: LucideIcons.banknoteArrowDown,
              variant: NbButtonVariant.secondary,
              onPressed: () => context.push('/policies/${p.id}/surrender'),
            ),
            NbButton(
              label: 'Policy loan',
              icon: LucideIcons.landmark,
              variant: NbButtonVariant.secondary,
              onPressed: () => context.push('/policies/${p.id}/loan'),
            ),
            if (isAgent)
              NbButton(
                label: 'Register death claim',
                icon: LucideIcons.fileWarning,
                variant: NbButtonVariant.danger,
                onPressed: () => context.push('/claims/new?policyId=${p.id}'),
              ),
          ],
        ),
        const SizedBox(height: 14),
        if (p.proposer != null)
          NbCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Policyholder',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 6),
                Text(p.proposer!.fullName),
                if (p.proposer!.mobile.isNotEmpty)
                  Text('Mobile: ${p.proposer!.mobile}'),
                if (p.proposer!.pan.isNotEmpty)
                  Text('PAN: ${NbFormatters.maskPan(p.proposer!.pan)}'),
              ],
            ),
          ),
        const SizedBox(height: 14),
        NbCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Nominees (${p.nominees.length})',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 8),
              if (p.nominees.isEmpty)
                const Text('No nominees returned.')
              else
                ...p.nominees.map(
                  (n) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '${n.fullName} (${NbFormatters.humanizeEnum(n.relation)})',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              if (n.appointeeName.isNotEmpty)
                                Text(
                                  'Appointee: ${n.appointeeName} (${n.appointeeRelation})',
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                            ],
                          ),
                        ),
                        if (n.isDeceased)
                          const Padding(
                            padding: EdgeInsets.only(right: 6),
                            child: NbChip(
                              status: 'LAPSED',
                              labelOverride: 'Deceased',
                            ),
                          ),
                        NbChip(
                          status: 'ACTIVE',
                          labelOverride: '${n.sharePercent.toStringAsFixed(0)}%',
                          colorOverride: NbColors.paper,
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
