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
import '../../payments/data/payment_models.dart';
import '../../payments/data/payment_repository.dart';
import '../../policies/data/policy_models.dart';
import '../../policies/data/policy_repository.dart';

class CustomerHomeScreen extends ConsumerStatefulWidget {
  const CustomerHomeScreen({super.key});

  @override
  ConsumerState<CustomerHomeScreen> createState() => _CustomerHomeScreenState();
}

class _CustomerHomeScreenState extends ConsumerState<CustomerHomeScreen> {
  List<PolicySummary> _policies = const [];
  List<LoanDetail> _loans = const [];
  List<DueInstallmentItem> _dues = const [];
  int _dueCount = 0;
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
    final repo = ref.read(policyRepositoryProvider);
    final paymentRepo = ref.read(paymentRepositoryProvider);
    try {
      final polRes = await repo.listPolicies(limit: 50);
      List<LoanDetail> loans = const [];
      try {
        loans = await repo.listLoans();
      } on ApiException catch (e) {
        if (!e.isNotImplemented) rethrow;
      }
      List<DueInstallmentItem> dues = const [];
      var dueCount = 0;
      try {
        final dueRes = await paymentRepo.listInstallments(
          status: 'DUE',
          limit: 20,
        );
        dues = dueRes.items;
        dueCount = dueRes.total;
      } on ApiException catch (e) {
        if (!e.isNotImplemented) rethrow;
      }
      if (!mounted) return;
      setState(() {
        _policies = polRes.items;
        _loans = loans;
        _dues = dues;
        _dueCount = dueCount;
      });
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

    return RefreshIndicator(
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
                  : _buildContent(context, user?.fullName ?? 'Customer')),
        ),
      ),
    );
  }

  Widget _buildContent(BuildContext context, String name) {
    final totalCover = _policies
        .where((p) =>
            p.status.toUpperCase() == 'IN_FORCE' ||
            p.status.toUpperCase() == 'PAID_UP')
        .fold<double>(
          0,
          (sum, p) => sum + (p.paidUpSumAssured ?? p.sumAssured),
        );

    final dueList = _dues.isNotEmpty
        ? ([..._dues]..sort((a, b) => a.dueDate.compareTo(b.dueDate)))
        : const <DueInstallmentItem>[];
    final firstDueInst = dueList.isNotEmpty ? dueList.first : null;
    final dueByPolicy = <int, DueInstallmentItem>{};
    for (final d in dueList) {
      dueByPolicy.putIfAbsent(d.policyId, () => d);
    }

    final nextDues = _policies
        .where((p) => p.nextDue != null)
        .map((p) => p.nextDue!)
        .toList()
      ..sort((a, b) => a.dueDate.compareTo(b.dueDate));
    final fallbackDue = nextDues.isNotEmpty ? nextDues.first : null;

    final nextDueAmount = firstDueInst?.amount ?? fallbackDue?.amount;
    final nextDueDate = firstDueInst?.dueDate ?? fallbackDue?.dueDate;
    final nextDuePolicyId = firstDueInst?.policyId;
    final nextDueSubtitle = firstDueInst != null
        ? '${firstDueInst.policyNumber} · ${NbFormatters.dateLabel(firstDueInst.dueDate)}'
        : (fallbackDue != null
            ? NbFormatters.dateLabel(fallbackDue.dueDate)
            : 'All paid up to date');

    final activeLoans = _loans
        .where((l) =>
            l.status.toUpperCase() != 'CLOSED' &&
            l.status.toUpperCase() != 'REJECTED')
        .toList();
    final loanOutstanding =
        activeLoans.fold<double>(0, (sum, l) => sum + l.totalOutstanding);
    final firstOpenLoan = activeLoans.isNotEmpty ? activeLoans.first : null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        NbAnimateEntry(
          index: 0,
          child: NbCard(
            color: NbColors.peach,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Hello, $name',
                  style: Theme.of(context).textTheme.headlineMedium,
                ),
                const SizedBox(height: 4),
                Text(
                  'Your active protection and policy actions at a glance.',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        NbResponsiveGrid(
          children: [
            NbStatCard(
              label: 'Active cover total',
              value: NbFormatters.inrCompact(totalCover),
              icon: LucideIcons.shieldCheck,
              accentColor: NbColors.mint,
              subtitle: '${_policies.length} policy(s)',
              onTap: () => context.go('/customer/policies'),
            ),
            NbStatCard(
              label: 'Next due',
              value: nextDueAmount != null
                  ? NbFormatters.inr(nextDueAmount)
                  : 'None',
              icon: LucideIcons.calendarClock,
              accentColor: NbColors.sky,
              subtitle: nextDueDate != null
                  ? nextDueSubtitle
                  : 'All paid up to date',
              onTap: () => nextDuePolicyId != null
                  ? context.push('/policies/$nextDuePolicyId')
                  : context.go('/customer/payments'),
            ),
            NbStatCard(
              label: 'Due instalments',
              value: '$_dueCount',
              icon: LucideIcons.receiptText,
              accentColor: _dueCount > 0 ? NbColors.marigold : NbColors.sage,
              subtitle: _dueCount > 0
                  ? 'Tap to view due schedule'
                  : 'All instalments settled',
              onTap: () => context.go('/customer/payments'),
            ),
            NbStatCard(
              label: 'Loan outstanding',
              value: NbFormatters.inr(loanOutstanding),
              icon: LucideIcons.landmark,
              accentColor:
                  loanOutstanding > 0 ? NbColors.lilac : NbColors.lemon,
              onTap: () => firstOpenLoan != null
                  ? context.push('/policies/${firstOpenLoan.policyId}/loan')
                  : context.go('/customer/policies'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        if (_policies.isNotEmpty) ...[
          Builder(
            builder: (context) {
              double inForceCover = 0;
              double paidUpCover = 0;
              double lapsedCover = 0;
              for (final p in _policies) {
                final st = p.status.trim().toUpperCase();
                final cover = p.paidUpSumAssured ?? p.sumAssured;
                if (st == 'IN_FORCE') {
                  inForceCover += cover;
                } else if (st == 'PAID_UP') {
                  paidUpCover += cover;
                } else if (st == 'LAPSED') {
                  lapsedCover += cover;
                }
              }
              return NbDonutBreakdownCard(
                title: 'Portfolio protection breakdown',
                subtitle: 'Live cover by policy status & active loan balance',
                centerLabel: 'Policies',
                centerValue: '${_policies.length}',
                emptyMessage: 'Cover chart updates as policies activate.',
                items: [
                  NbChartDatum(
                    label: 'In-force cover',
                    value: inForceCover,
                    color: NbColors.mint,
                  ),
                  NbChartDatum(
                    label: 'Paid-up cover',
                    value: paidUpCover,
                    color: NbColors.lilac,
                  ),
                  if (lapsedCover > 0)
                    NbChartDatum(
                      label: 'Lapsed cover',
                      value: lapsedCover,
                      color: NbColors.coral,
                    ),
                  if (loanOutstanding > 0)
                    NbChartDatum(
                      label: 'Open loan balance',
                      value: loanOutstanding,
                      color: NbColors.marigold,
                    ),
                ],
              );
            },
          ),
          const SizedBox(height: 16),
        ],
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
                label: 'My policies',
                icon: LucideIcons.shield,
                variant: NbButtonVariant.primary,
                onPressed: () => context.go('/customer/policies'),
              ),
              NbButton(
                label: 'Payments & receipts',
                icon: LucideIcons.receiptText,
                variant: NbButtonVariant.mint,
                onPressed: () => context.go('/customer/payments'),
              ),
              NbButton(
                label: 'Quick quote',
                icon: LucideIcons.calculator,
                variant: NbButtonVariant.accent,
                onPressed: () => context.go('/customer/quote'),
              ),
              NbButton(
                label: 'Change password',
                icon: LucideIcons.keyRound,
                variant: NbButtonVariant.secondary,
                onPressed: () => context.push('/change-password'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        Text(
          'My policies',
          style: Theme.of(context).textTheme.titleLarge,
        ),
        const SizedBox(height: 10),
        if (_policies.isEmpty)
          NbEmpty(
            title: 'No policies linked yet',
            message: 'Use Quick Quote to estimate cover or contact your agent.',
            actionLabel: 'Get a quote',
            onAction: () => context.go('/customer/quote'),
          )
        else
          ...List.generate(_policies.length, (index) {
            final p = _policies[index];
            final policyDue = dueByPolicy[p.id];
            final policyDueDate = policyDue?.dueDate ?? p.nextDue?.dueDate;
            final policyDueAmt = policyDue?.amount ?? p.nextDue?.amount;
            return NbAnimateEntry(
              index: index,
              child: Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: NbCard(
                  onTap: () => context.push('/policies/${p.id}'),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              p.policyNumber,
                              style: nbHeroNumberStyle(fontSize: 19),
                            ),
                          ),
                          NbChip(status: p.status),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        p.plan.name,
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      Text(
                        'Sum assured: ${NbFormatters.inrCompact(p.sumAssured)} · Instalment: ${NbFormatters.inr(p.installmentAmount)}',
                        style: nbTabularStyle(fontSize: 13.5),
                      ),
                      if (policyDueDate != null && policyDueAmt != null)
                        Text(
                          'Next due: ${NbFormatters.dateLabel(policyDueDate)} (${NbFormatters.inr(policyDueAmt)})',
                          style: Theme.of(context)
                              .textTheme
                              .bodySmall
                              ?.copyWith(
                                color: NbColors.cobalt,
                                fontWeight: FontWeight.w700,
                              ),
                        ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          NbButton(
                            label: 'Schedule',
                            compact: true,
                            fullWidth: false,
                            variant: NbButtonVariant.secondary,
                            onPressed: () =>
                                context.push('/policies/${p.id}/schedule'),
                          ),
                          NbButton(
                            label: 'Loan',
                            compact: true,
                            fullWidth: false,
                            variant: NbButtonVariant.secondary,
                            onPressed: () =>
                                context.push('/policies/${p.id}/loan'),
                          ),
                          NbButton(
                            label: 'Surrender',
                            compact: true,
                            fullWidth: false,
                            variant: NbButtonVariant.secondary,
                            onPressed: () =>
                                context.push('/policies/${p.id}/surrender'),
                          ),
                          if (p.status.toUpperCase() == 'LAPSED')
                            NbButton(
                              label: 'Revive',
                              compact: true,
                              fullWidth: false,
                              variant: NbButtonVariant.accent,
                              onPressed: () =>
                                  context.push('/policies/${p.id}/revival'),
                            ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            );
          }),
      ],
    );
  }
}
