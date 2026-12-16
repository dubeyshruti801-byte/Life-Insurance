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
    try {
      final polRes = await repo.listPolicies(limit: 50);
      List<LoanDetail> loans = const [];
      try {
        loans = await repo.listLoans();
      } on ApiException catch (e) {
        if (!e.isNotImplemented) rethrow;
      }
      if (!mounted) return;
      setState(() {
        _policies = polRes.items;
        _loans = loans;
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

    final nextDues = _policies
        .where((p) => p.nextDue != null)
        .map((p) => p.nextDue!)
        .toList()
      ..sort((a, b) => a.dueDate.compareTo(b.dueDate));
    final earliestDue = nextDues.isNotEmpty ? nextDues.first : null;

    final loanOutstanding = _loans
        .where((l) =>
            l.status.toUpperCase() != 'CLOSED' &&
            l.status.toUpperCase() != 'REJECTED')
        .fold<double>(0, (sum, l) => sum + l.totalOutstanding);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        NbCard(
          color: NbColors.marigold,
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
        const SizedBox(height: 14),
        NbResponsiveGrid(
          children: [
            NbStatCard(
              label: 'Active cover total',
              value: NbFormatters.inrCompact(totalCover),
              icon: LucideIcons.shieldCheck,
              accentColor: NbColors.mint,
              subtitle: '${_policies.length} policy(s)',
            ),
            NbStatCard(
              label: 'Next due',
              value: earliestDue != null
                  ? NbFormatters.inr(earliestDue.amount)
                  : 'None',
              icon: LucideIcons.calendarClock,
              accentColor: NbColors.surface,
              subtitle: earliestDue != null
                  ? NbFormatters.dateLabel(earliestDue.dueDate)
                  : 'All paid up to date',
            ),
            NbStatCard(
              label: 'Loan outstanding',
              value: NbFormatters.inr(loanOutstanding),
              icon: LucideIcons.landmark,
              accentColor: loanOutstanding > 0 ? NbColors.lilac : NbColors.surface,
            ),
          ],
        ),
        const SizedBox(height: 16),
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
          ..._policies.map(
            (p) => Padding(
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
                    if (p.nextDue != null)
                      Text(
                        'Next due: ${NbFormatters.dateLabel(p.nextDue!.dueDate)} (${NbFormatters.inr(p.nextDue!.amount)})',
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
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
          ),
      ],
    );
  }
}
