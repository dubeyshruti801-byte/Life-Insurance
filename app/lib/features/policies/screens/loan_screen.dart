import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../../auth/providers/auth_provider.dart';
import '../data/policy_models.dart';
import '../data/policy_repository.dart';

class LoanScreen extends ConsumerStatefulWidget {
  final int policyId;

  const LoanScreen({super.key, required this.policyId});

  @override
  ConsumerState<LoanScreen> createState() => _LoanScreenState();
}

class _LoanScreenState extends ConsumerState<LoanScreen> {
  LoanEligibility? _eligibility;
  LoanDetail? _activeLoan;
  List<LoanDetail> _loans = const [];
  bool _loading = true;
  bool _submitting = false;
  ApiException? _error;

  final _requestAmountCtrl = TextEditingController();
  final _repayAmountCtrl = TextEditingController();
  final _refCtrl = TextEditingController();
  String _repayMethod = 'UPI';

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _requestAmountCtrl.dispose();
    _repayAmountCtrl.dispose();
    _refCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    final repo = ref.read(policyRepositoryProvider);
    try {
      LoanEligibility elig;
      try {
        elig = await repo.getLoanEligibility(widget.policyId);
      } on ApiException catch (e) {
        if (!e.isBusinessRule && !e.isNotFound && !e.isNotImplemented) rethrow;
        elig = LoanEligibility(
          eligible: false,
          reason: e.message,
          surrenderValue: 0,
          maxLoan: 0,
        );
      }
      List<LoanDetail> loans = const [];
      try {
        loans = await repo.listLoans(policyId: widget.policyId);
      } on ApiException catch (e) {
        if (!e.isNotImplemented) rethrow;
      }
      LoanDetail? detail;
      if (elig.openLoanId != null) {
        detail = await repo.getLoanDetail(elig.openLoanId!);
      } else if (loans.isNotEmpty) {
        detail = await repo.getLoanDetail(loans.first.id);
      }
      if (!mounted) return;
      setState(() {
        _eligibility = elig;
        _loans = loans;
        _activeLoan = detail;
        if (elig.eligible && _requestAmountCtrl.text.isEmpty) {
          _requestAmountCtrl.text = elig.maxLoan.toStringAsFixed(2);
        }
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = ApiException.fromError(
          e,
          fallback: 'Could not load policy loan details. Please try again.',
        );
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _requestLoan() async {
    FocusScope.of(context).unfocus();
    final amount = double.tryParse(_requestAmountCtrl.text.trim());
    if (amount == null || amount <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a valid loan amount')),
      );
      return;
    }

    setState(() => _submitting = true);
    try {
      await ref.read(policyRepositoryProvider).requestLoan(
            policyId: widget.policyId,
            amount: amount,
          );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Loan request submitted')),
      );
      await _load();
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.message)),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Could not submit loan request. Please retry.'),
        ),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  Future<void> _submitRepayment(int loanId) async {
    FocusScope.of(context).unfocus();
    final amount = double.tryParse(_repayAmountCtrl.text.trim());
    if (amount == null || amount <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a valid repayment amount')),
      );
      return;
    }
    if (_activeLoan != null &&
        _activeLoan!.totalOutstanding > 0 &&
        amount > _activeLoan!.totalOutstanding + 0.01) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Repayment cannot exceed outstanding balance (${NbFormatters.inr(_activeLoan!.totalOutstanding)})',
          ),
        ),
      );
      return;
    }
    if (_refCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter your UPI or bank reference number')),
      );
      return;
    }

    setState(() => _submitting = true);
    try {
      await ref.read(policyRepositoryProvider).repayLoan(
            loanId: loanId,
            amount: amount,
            paymentMethod: _repayMethod,
            referenceNumber: _refCtrl.text,
          );
      if (!mounted) return;
      _repayAmountCtrl.clear();
      _refCtrl.clear();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Loan repayment recorded')),
      );
      await _load();
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.message)),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Could not record loan repayment. Please retry.'),
        ),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider).user;
    final isCustomer = user?.isCustomer == true;

    return Scaffold(
      appBar: AppBar(title: const Text('Policy loan (FR-19)')),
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
                      : Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            if (_eligibility != null) ...[
                              NbAnimateEntry(
                                index: 0,
                                child: NbCard(
                                  color: _eligibility!.eligible
                                      ? NbColors.mint
                                      : NbColors.paper,
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        mainAxisAlignment:
                                            MainAxisAlignment.spaceBetween,
                                        children: [
                                          Expanded(
                                            child: Text(
                                              'Max loan (80% of surrender)',
                                              style: Theme.of(context)
                                                  .textTheme
                                                  .titleMedium,
                                            ),
                                          ),
                                          const SizedBox(width: 8),
                                          NbChip(
                                            status: _eligibility!.eligible
                                                ? 'APPROVED'
                                                : 'PENDING',
                                            labelOverride: _eligibility!.eligible
                                                ? 'Eligible'
                                                : 'Not eligible',
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 6),
                                      Text(
                                        NbFormatters.inr(_eligibility!.maxLoan),
                                        style: nbHeroNumberStyle(fontSize: 28),
                                      ),
                                      Text(
                                        'Surrender value: ${NbFormatters.inr(_eligibility!.surrenderValue)}',
                                      ),
                                      if (_eligibility!.reason != null &&
                                          _eligibility!.reason!.isNotEmpty)
                                        Padding(
                                          padding:
                                              const EdgeInsets.only(top: 6),
                                          child: Text(_eligibility!.reason!),
                                        ),
                                    ],
                                  ),
                                ),
                              ),
                              const SizedBox(height: 12),
                              NbAnimateEntry(
                                index: 1,
                                child: NbBreakdown(
                                  title: 'Show your working',
                                  subtitle: 'BR-13 policy loan rules',
                                  steps: [
                                    NbBreakdownStep(
                                      ruleCode: 'BR-13',
                                      label: 'Surrender value',
                                      value: NbFormatters.inr(
                                        _eligibility!.surrenderValue,
                                      ),
                                    ),
                                    NbBreakdownStep(
                                      ruleCode: 'BR-13',
                                      label: 'Maximum loan limit (80%)',
                                      value: NbFormatters.inr(
                                          _eligibility!.maxLoan),
                                      detail:
                                          '10% p.a. simple interest accrued daily; repayments clear interest first.',
                                    ),
                                  ],
                                ),
                              ),
                              if (_eligibility!.maxLoan > 0) ...[
                                const SizedBox(height: 12),
                                NbDonutBreakdownCard(
                                  title: 'Loan ceiling & utilization (80% of SV)',
                                  subtitle: 'Maximum eligible borrowing vs current outstanding balance',
                                  centerLabel: 'Max Loan',
                                  centerValue: NbFormatters.inrCompact(
                                    _eligibility!.maxLoan.round(),
                                  ),
                                  items: [
                                    NbChartDatum(
                                      label: 'Principal out.',
                                      value: _activeLoan?.principalOutstanding ?? 0,
                                      color: NbColors.coral,
                                    ),
                                    NbChartDatum(
                                      label: 'Accrued interest',
                                      value: _activeLoan?.accruedInterest ?? 0,
                                      color: NbColors.marigold,
                                    ),
                                    NbChartDatum(
                                      label: 'Available headroom',
                                      value: (_eligibility!.maxLoan -
                                              (_activeLoan?.totalOutstanding ?? 0))
                                          .clamp(0.0, _eligibility!.maxLoan),
                                      color: NbColors.mint,
                                    ),
                                  ],
                                ),
                              ],
                              const SizedBox(height: 12),
                              const NbStepFlowDiagram(
                                title: 'Interest-first loan repayment flow',
                                subtitle: 'Every repayment clears daily accrued interest before reducing principal',
                                cardColor: NbColors.creamAlt,
                                steps: [
                                  NbFlowStep(
                                    title: '1. Approved',
                                    subtitle: 'Disbursed to bank',
                                    color: NbColors.sky,
                                  ),
                                  NbFlowStep(
                                    title: '2. Accrues',
                                    subtitle: '10% p.a. simple',
                                    color: NbColors.lemon,
                                  ),
                                  NbFlowStep(
                                    title: '3. Interest First',
                                    subtitle: 'Settled from payment',
                                    color: NbColors.marigold,
                                  ),
                                  NbFlowStep(
                                    title: '4. Principal & Close',
                                    subtitle: 'Closes at ₹0.00',
                                    color: NbColors.mint,
                                  ),
                                ],
                              ),
                            ],
                            if (isCustomer &&
                                _eligibility != null &&
                                _eligibility!.eligible &&
                                _eligibility!.openLoanId == null) ...[
                              const SizedBox(height: 14),
                              NbCard(
                                child: Column(
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
                                  children: [
                                    Text(
                                      'Request policy loan',
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleLarge,
                                    ),
                                    const SizedBox(height: 10),
                                    NbMoneyField(
                                      label: 'Loan amount',
                                      controller: _requestAmountCtrl,
                                      helperText:
                                          'Up to ${NbFormatters.inr(_eligibility!.maxLoan)}',
                                    ),
                                    const SizedBox(height: 14),
                                    NbButton(
                                      label: 'Submit loan request',
                                      icon: LucideIcons.landmark,
                                      loading: _submitting,
                                      onPressed: _requestLoan,
                                    ),
                                  ],
                                ),
                              ),
                            ],
                            if (_activeLoan != null) ...[
                              const SizedBox(height: 14),
                              NbAnimateEntry(
                                index: 2,
                                child: NbCard(
                                  color: NbColors.marigold,
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            'Loan #${_activeLoan!.id}',
                                            style: Theme.of(context)
                                                .textTheme
                                                .titleLarge,
                                          ),
                                        ),
                                        NbChip(status: _activeLoan!.status),
                                      ],
                                    ),
                                    const SizedBox(height: 8),
                                    Text(
                                      NbFormatters.inr(
                                        _activeLoan!.totalOutstanding,
                                      ),
                                      style: nbHeroNumberStyle(fontSize: 28),
                                    ),
                                    Text(
                                      'Principal: ${NbFormatters.inr(_activeLoan!.principalOutstanding)} · Interest (${_activeLoan!.interestRate.toStringAsFixed(0)}% p.a.): ${NbFormatters.inr(_activeLoan!.accruedInterest)}',
                                      style: nbTabularStyle(fontSize: 13.5),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                              if (isCustomer &&
                                  (_activeLoan!.status.toUpperCase() ==
                                          'ACTIVE' ||
                                      _activeLoan!.status.toUpperCase() ==
                                          'DISBURSED' ||
                                      _activeLoan!.status.toUpperCase() ==
                                          'APPROVED') &&
                                  _activeLoan!.totalOutstanding > 0) ...[
                                const SizedBox(height: 12),
                                NbCard(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.stretch,
                                    children: [
                                      Text(
                                        'Repay loan (interest cleared first)',
                                        style: Theme.of(context)
                                            .textTheme
                                            .titleLarge,
                                      ),
                                      const SizedBox(height: 10),
                                      NbMoneyField(
                                        label: 'Repayment amount',
                                        controller: _repayAmountCtrl,
                                        helperText:
                                            'Max ${NbFormatters.inr(_activeLoan!.totalOutstanding)}',
                                      ),
                                      const SizedBox(height: 10),
                                      NbSelect<String>(
                                        label: 'Payment method',
                                        value: _repayMethod,
                                        options: const [
                                          NbSelectOption(
                                              value: 'UPI', label: 'UPI'),
                                          NbSelectOption(
                                              value: 'NET_BANKING',
                                              label: 'Net Banking'),
                                        ],
                                        onChanged: (v) {
                                          if (v != null) {
                                            setState(() => _repayMethod = v);
                                          }
                                        },
                                      ),
                                      const SizedBox(height: 10),
                                      NbTextField(
                                        label: 'Transaction reference number',
                                        controller: _refCtrl,
                                      ),
                                      const SizedBox(height: 14),
                                      NbButton(
                                        label: 'Submit repayment',
                                        icon: LucideIcons.check,
                                        variant: NbButtonVariant.mint,
                                        loading: _submitting,
                                        onPressed: () =>
                                            _submitRepayment(_activeLoan!.id),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                              const SizedBox(height: 12),
                              Text(
                                'Loan ledger',
                                style: Theme.of(context).textTheme.titleLarge,
                              ),
                              const SizedBox(height: 8),
                              if (_activeLoan!.transactions.isEmpty)
                                const NbEmpty(
                                  title: 'No transactions yet',
                                  message:
                                      'Disbursement and repayment entries appear here once approved.',
                                )
                              else
                                ..._activeLoan!.transactions.map(
                                  (tx) => Padding(
                                    padding: const EdgeInsets.only(bottom: 8),
                                    child: NbCard(
                                      padding: const EdgeInsets.all(12),
                                      child: Row(
                                        children: [
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.start,
                                              children: [
                                                Text(
                                                  NbFormatters.humanizeEnum(
                                                    tx.transactionType,
                                                  ),
                                                  style: const TextStyle(
                                                    fontWeight: FontWeight.w800,
                                                  ),
                                                ),
                                                Text(
                                                  NbFormatters.dateLabel(
                                                    tx.transactionDate,
                                                  ),
                                                  style: Theme.of(context)
                                                      .textTheme
                                                      .bodySmall,
                                                ),
                                                if (tx.referenceNumber !=
                                                        null &&
                                                    tx.referenceNumber!
                                                        .isNotEmpty)
                                                  Text(
                                                    'Ref: ${tx.referenceNumber}',
                                                    style: Theme.of(context)
                                                        .textTheme
                                                        .bodySmall,
                                                  ),
                                              ],
                                            ),
                                          ),
                                          Text(
                                            NbFormatters.inr(tx.amount),
                                            style: nbTabularStyle(
                                              fontSize: 15,
                                              fontWeight: FontWeight.w800,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ),
                            ] else if (_loans.isEmpty) ...[
                              const SizedBox(height: 14),
                              const NbEmpty(
                                title: 'No policy loans',
                                message: 'No loans requested on this policy.',
                              ),
                            ],
                          ],
                        )),
            ),
          ),
        ),
      ),
    );
  }
}
