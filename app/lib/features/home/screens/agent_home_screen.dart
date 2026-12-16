import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../../auth/providers/auth_provider.dart';
import '../../payments/data/payment_models.dart';
import '../../payments/data/payment_repository.dart';
import '../../proposals/data/proposal_repository.dart';
import '../../reports/data/report_models.dart';
import '../../reports/data/report_repository.dart';

class AgentHomeScreen extends ConsumerStatefulWidget {
  const AgentHomeScreen({super.key});

  @override
  ConsumerState<AgentHomeScreen> createState() => _AgentHomeScreenState();
}

class _AgentHomeScreenState extends ConsumerState<AgentHomeScreen> {
  String _month = DateFormat('yyyy-MM').format(DateTime.now());
  DashboardSummary? _summary;
  int _customerCount = 0;
  int _proposalCount = 0;
  List<DueInstallmentItem> _upcomingDues = const [];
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
      final res = await ref
          .read(reportRepositoryProvider)
          .getAgentSummary(month: _month);

      var customerCount = 0;
      var proposalCount = 0;
      List<DueInstallmentItem> upcomingDues = const [];
      final proposalRepo = ref.read(proposalRepositoryProvider);
      final paymentRepo = ref.read(paymentRepositoryProvider);
      try {
        final custRes = await proposalRepo.listProposers(limit: 1);
        customerCount = custRes.total;
      } catch (_) {}
      try {
        final propRes = await proposalRepo.listProposals(limit: 1);
        proposalCount = propRes.total;
      } catch (_) {}
      try {
        final dueRes = await paymentRepo.listInstallments(
          status: 'DUE',
          limit: 5,
        );
        upcomingDues = dueRes.items;
      } catch (_) {}

      if (!mounted) return;
      setState(() {
        _summary = res;
        _customerCount = customerCount;
        _proposalCount = proposalCount;
        _upcomingDues = upcomingDues;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = ApiException.fromError(
          e,
          fallback: 'Could not load dashboard summary. Please try again.',
        );
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _pickMonth() async {
    final current = DateTime.tryParse('$_month-01') ?? DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: current,
      firstDate: DateTime(2020, 1, 1),
      lastDate: DateTime(2035, 12, 31),
    );
    if (picked != null) {
      setState(() => _month = DateFormat('yyyy-MM').format(picked));
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider).user;

    return RefreshIndicator(
      onRefresh: _load,
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: NbResponsiveContainer(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              NbAnimateEntry(
                index: 0,
                child: NbCard(
                  color: NbColors.apricot,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              'Agent workspace',
                              style: Theme.of(context).textTheme.headlineMedium,
                            ),
                          ),
                          NbButton(
                            label: _month,
                            icon: LucideIcons.calendar,
                            compact: true,
                            fullWidth: false,
                            variant: NbButtonVariant.secondary,
                            onPressed: _pickMonth,
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Signed in as ${user?.fullName ?? 'Agent'} · Scoped to your own customers',
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 14),
              if (_loading)
                const NbSkeleton(count: 3)
              else if (_error != null)
                NbErrorState(
                  message: _error!.message,
                  isOffline: _error!.isOffline,
                  onRetry: _load,
                )
              else if (_summary != null) ...[
                NbResponsiveGrid(
                  children: [
                    NbStatCard(
                      label: 'My customers',
                      value: '$_customerCount',
                      icon: LucideIcons.users,
                      accentColor: NbColors.peach,
                      onTap: () => context.go('/agent/customers'),
                    ),
                    NbStatCard(
                      label: 'My proposals',
                      value: '$_proposalCount',
                      icon: LucideIcons.fileText,
                      accentColor: NbColors.lemon,
                      onTap: () => context.go('/agent/customers'),
                    ),
                    NbStatCard(
                      label: 'Policies issued',
                      value: '${_summary!.policiesIssued}',
                      icon: LucideIcons.fileCheck,
                      accentColor: NbColors.mint,
                      onTap: () => context.push('/policies'),
                    ),
                    NbStatCard(
                      label: 'Premium collected',
                      value: NbFormatters.inr(_summary!.premiumCollected),
                      icon: LucideIcons.indianRupee,
                      accentColor: NbColors.sky,
                      onTap: () => context.push('/reports'),
                    ),
                    NbStatCard(
                      label: 'Instalments overdue',
                      value: '${_summary!.installmentsOverdue}',
                      icon: LucideIcons.clockAlert,
                      accentColor: NbColors.marigold,
                      onTap: () => context.go('/agent/dues'),
                    ),
                    NbStatCard(
                      label: 'Policies lapsed',
                      value: '${_summary!.policiesLapsed}',
                      icon: LucideIcons.triangleAlert,
                      accentColor: NbColors.coral,
                      onTap: () => context.push('/reports'),
                    ),
                    NbStatCard(
                      label: 'Open claims',
                      value: '${_summary!.openClaims}',
                      icon: LucideIcons.heartPulse,
                      accentColor: NbColors.blush,
                      onTap: () => context.push('/claims'),
                    ),
                    NbStatCard(
                      label: 'Loan outstanding',
                      value: NbFormatters.inr(_summary!.loanOutstanding),
                      icon: LucideIcons.landmark,
                      accentColor: NbColors.lilac,
                      onTap: () => context.push('/policies'),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                NbBarComparisonCard(
                  title: 'Monthly activity overview ($_month)',
                  subtitle: 'Counts synchronized live with agent reports',
                  formatAsCurrency: false,
                  bars: [
                    NbChartDatum(
                      label: 'Issued',
                      value: _summary!.policiesIssued.toDouble(),
                      color: NbColors.mint,
                    ),
                    NbChartDatum(
                      label: 'Overdue',
                      value: _summary!.installmentsOverdue.toDouble(),
                      color: NbColors.marigold,
                    ),
                    NbChartDatum(
                      label: 'Lapsed',
                      value: _summary!.policiesLapsed.toDouble(),
                      color: NbColors.coral,
                    ),
                    NbChartDatum(
                      label: 'Claims',
                      value: _summary!.openClaims.toDouble(),
                      color: NbColors.blush,
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                NbStepFlowDiagram(
                  title: 'Agent workflow',
                  subtitle: 'Tap any stage to open that workflow directly',
                  cardColor: NbColors.creamAlt,
                  steps: [
                    NbFlowStep(
                      title: '1. Quote',
                      subtitle: 'Calculate rate',
                      icon: LucideIcons.calculator,
                      color: NbColors.lemon,
                      onTap: () => context.go('/agent/quote'),
                    ),
                    NbFlowStep(
                      title: '2. Proposal',
                      subtitle: 'KYC & nominees',
                      icon: LucideIcons.filePlus,
                      color: NbColors.sky,
                      onTap: () => context.push('/proposals/new'),
                    ),
                    NbFlowStep(
                      title: '3. Dues',
                      subtitle: 'Follow-ups',
                      icon: LucideIcons.clockAlert,
                      color: NbColors.marigold,
                      onTap: () => context.go('/agent/dues'),
                    ),
                    NbFlowStep(
                      title: '4. Collect',
                      subtitle: 'Record receipt',
                      icon: LucideIcons.indianRupee,
                      color: NbColors.mint,
                      onTap: () => context.push('/receipts/new'),
                    ),
                    NbFlowStep(
                      title: '5. Claim',
                      subtitle: 'Nominee filing',
                      icon: LucideIcons.heartPulse,
                      color: NbColors.blush,
                      onTap: () => context.push('/claims/new'),
                    ),
                  ],
                ),
              ],
              const SizedBox(height: 16),
              NbCard(
                color: NbColors.surface,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Upcoming customer dues',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                        ),
                        NbButton(
                          label: 'View dues',
                          compact: true,
                          fullWidth: false,
                          variant: NbButtonVariant.secondary,
                          onPressed: () => context.go('/agent/dues'),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    if (_upcomingDues.isEmpty)
                      const NbEmpty(
                        title: 'No upcoming dues',
                        message: 'Assigned customer instalments are up to date.',
                      )
                    else
                      ..._upcomingDues.map(
                        (d) => Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: NbCard(
                            color: NbColors.subtleSurface,
                            padding: const EdgeInsets.all(12),
                            onTap: () => context.push('/policies/${d.policyId}'),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        '${d.policyNumber} · ${d.proposerName}',
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                      Text(
                                        'Due ${NbFormatters.dateLabel(d.dueDate)}${d.daysOverdue > 0 ? ' · ${d.daysOverdue}d overdue' : ''}',
                                        style: Theme.of(context)
                                            .textTheme
                                            .bodySmall,
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.end,
                                  children: [
                                    Text(
                                      NbFormatters.inr(d.amount),
                                      style: nbTabularStyle(
                                        fontSize: 13,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    NbChip(
                                      status: d.lapseRisk == 'NONE'
                                          ? d.status
                                          : d.lapseRisk,
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              NbAnimateEntry(
                index: 1,
                child: Text(
                  'Quick actions',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
              ),
              const SizedBox(height: 10),
              NbAnimateEntry(
                index: 2,
                child: NbResponsiveGrid(
                  children: [
                    NbButton(
                      label: 'New proposal (FR-05)',
                      icon: LucideIcons.filePlus,
                      variant: NbButtonVariant.primary,
                      onPressed: () => context.push('/proposals/new'),
                    ),
                    NbButton(
                      label: 'Due follow-ups (FR-11)',
                      icon: LucideIcons.clockAlert,
                      variant: NbButtonVariant.accent,
                      onPressed: () => context.go('/agent/dues'),
                    ),
                    NbButton(
                      label: 'Record payment (FR-12)',
                      icon: LucideIcons.indianRupee,
                      variant: NbButtonVariant.mint,
                      onPressed: () => context.push('/receipts/new'),
                    ),
                    NbButton(
                      label: 'Quick quote (FR-01)',
                      icon: LucideIcons.calculator,
                      variant: NbButtonVariant.secondary,
                      onPressed: () => context.go('/agent/quote'),
                    ),
                    NbButton(
                      label: 'Register claim (FR-20)',
                      icon: LucideIcons.fileWarning,
                      variant: NbButtonVariant.danger,
                      onPressed: () => context.push('/claims/new'),
                    ),
                    NbButton(
                      label: 'Agent reports (FR-26)',
                      icon: LucideIcons.barChart3,
                      variant: NbButtonVariant.secondary,
                      onPressed: () => context.push('/reports'),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
