import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/utils/launcher_helper.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../../policies/data/policy_models.dart';
import '../../policies/data/policy_repository.dart';
import '../data/payment_repository.dart';

class RecordPaymentScreen extends ConsumerStatefulWidget {
  final int? initialPolicyId;

  const RecordPaymentScreen({super.key, this.initialPolicyId});

  @override
  ConsumerState<RecordPaymentScreen> createState() =>
      _RecordPaymentScreenState();
}

class _RecordPaymentScreenState extends ConsumerState<RecordPaymentScreen> {
  final _formKey = GlobalKey<FormState>();
  final _refCtrl = TextEditingController();
  List<PolicySummary> _policies = const [];
  List<ScheduleInstallment> _dueSchedule = const [];
  int? _policyId;
  int _installmentCount = 1;
  String _paymentMethod = 'UPI';

  bool _loadingPolicies = true;
  bool _loadingSchedule = false;
  bool _submitting = false;
  ApiException? _error;
  String? _submitError;
  Map<String, String> _fields = const {};
  ReceiptItem? _created;

  @override
  void initState() {
    super.initState();
    _policyId = widget.initialPolicyId;
    _loadPolicies();
  }

  @override
  void dispose() {
    _refCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadPolicies() async {
    setState(() {
      _loadingPolicies = true;
      _error = null;
    });
    try {
      final res = await ref
          .read(policyRepositoryProvider)
          .listPolicies(status: 'IN_FORCE', limit: 50);
      if (!mounted) return;
      setState(() {
        _policies = res.items;
        if (_policyId == null && _policies.isNotEmpty) {
          _policyId = _policies.first.id;
        }
      });
      if (_policyId != null) {
        await _loadDueSchedule(_policyId!);
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = ApiException.fromError(
          e,
          fallback: 'Could not load eligible policies. Please try again.',
        );
      });
    } finally {
      if (mounted) setState(() => _loadingPolicies = false);
    }
  }

  Future<void> _loadDueSchedule(int policyId) async {
    setState(() {
      _loadingSchedule = true;
      _dueSchedule = const [];
    });
    try {
      final schedule =
          await ref.read(policyRepositoryProvider).getSchedule(policyId);
      if (!mounted || _policyId != policyId) return;
      final due = schedule
          .where((s) => s.status.toUpperCase() == 'DUE')
          .toList()
        ..sort((a, b) => a.installmentNumber.compareTo(b.installmentNumber));
      setState(() {
        _dueSchedule = due;
        final active = _policies.firstWhere(
          (p) => p.id == policyId,
          orElse: () => _policies.first,
        );
        final cap = _maxCountFor(active);
        if (_installmentCount > cap) _installmentCount = cap;
      });
    } catch (_) {
      if (!mounted || _policyId != policyId) return;
      setState(() => _dueSchedule = const []);
    } finally {
      if (mounted && _policyId == policyId) {
        setState(() => _loadingSchedule = false);
      }
    }
  }

  int _maxCountFor(PolicySummary policy) {
    final int modeCap;
    switch (policy.paymentMode.toUpperCase()) {
      case 'MONTHLY':
        modeCap = 12;
        break;
      case 'QUARTERLY':
        modeCap = 4;
        break;
      case 'HALF_YEARLY':
        modeCap = 2;
        break;
      default:
        modeCap = 2;
        break;
    }
    if (_dueSchedule.isNotEmpty) {
      return math.max(1, math.min(modeCap, _dueSchedule.length));
    }
    return modeCap;
  }

  double _computedAmount(PolicySummary policy, int count) {
    if (_dueSchedule.isNotEmpty) {
      final sum = _dueSchedule
          .take(count)
          .fold<double>(0, (s, item) => s + item.amount);
      return double.parse(sum.toStringAsFixed(2));
    }
    return double.parse((policy.installmentAmount * count).toStringAsFixed(2));
  }

  Future<void> _submit(PolicySummary policy) async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;

    final amount = _computedAmount(policy, _installmentCount);

    setState(() {
      _submitting = true;
      _submitError = null;
      _fields = const {};
    });

    try {
      final receipt = await ref.read(paymentRepositoryProvider).recordPayment(
            policyId: policy.id,
            installmentCount: _installmentCount,
            amount: amount,
            paymentMethod: _paymentMethod,
            referenceNumber: _refCtrl.text,
          );
      if (!mounted) return;
      setState(() => _created = receipt);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _submitError = e.message;
        _fields = e.fields;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _submitError = 'Could not record payment. Please check details and retry.';
        _fields = const {};
      });
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Record payment (FR-12)')),
      body: SafeArea(
        child: SingleChildScrollView(
          child: NbResponsiveContainer(
            child: _loadingPolicies
                ? const NbSkeleton(count: 3)
                : (_error != null
                    ? NbErrorState(
                        message: _error!.message,
                        isOffline: _error!.isOffline,
                        onRetry: _loadPolicies,
                      )
                    : _policies.isEmpty
                        ? const NbEmpty(
                            title: 'No in-force policies',
                            message:
                                'Payments can only be recorded on IN_FORCE policies (lapsed policies require revival).',
                          )
                        : _created != null
                            ? _buildReceiptSuccess(context, _created!)
                            : _buildForm(context)),
          ),
        ),
      ),
    );
  }

  Widget _buildReceiptSuccess(BuildContext context, ReceiptItem r) {
    final policy = _policies.firstWhere(
      (p) => p.id == _policyId,
      orElse: () => _policies.first,
    );
    return NbAnimateEntry(
      index: 0,
      child: NbCard(
        color: NbColors.mint,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Icon(LucideIcons.circleCheck, size: 40),
            const SizedBox(height: 10),
            Text(
              'Payment recorded',
              style: Theme.of(context).textTheme.headlineLarge,
            ),
            const SizedBox(height: 6),
            Text(r.receiptNumber, style: nbHeroNumberStyle(fontSize: 26)),
            Text(
              NbFormatters.inr(r.amount),
              style: nbHeroNumberStyle(fontSize: 22),
            ),
            Text('Policy: ${policy.policyNumber}'),
            const SizedBox(height: 16),
            NbButton(
              label: 'Share receipt as text',
              icon: LucideIcons.share2,
              variant: NbButtonVariant.accent,
              onPressed: () => LauncherHelper.shareTextReceipt(
                context,
                title: r.receiptNumber,
                text: r.toShareText(policyNo: policy.policyNumber),
              ),
            ),
            const SizedBox(height: 10),
            NbButton(
              label: 'Done',
              variant: NbButtonVariant.secondary,
              onPressed: () {
                if (context.canPop()) {
                  context.pop(true);
                } else {
                  context.go('/agent/dues');
                }
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildForm(BuildContext context) {
    final activePolicy = _policies.firstWhere(
      (p) => p.id == _policyId,
      orElse: () => _policies.first,
    );
    final maxCount = _maxCountFor(activePolicy);
    if (_installmentCount > maxCount) _installmentCount = maxCount;
    final selectedDue = _dueSchedule.take(_installmentCount).toList();
    final totalAmount = _computedAmount(activePolicy, _installmentCount);

    return NbCard(
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_submitError != null) ...[
              NbErrorState(message: _submitError!),
              const SizedBox(height: 14),
            ],
            NbSelect<int>(
              label: 'In-force policy',
              value: activePolicy.id,
              errorText: _fields['policyId'],
              options: _policies
                  .map(
                    (p) => NbSelectOption<int>(
                      value: p.id,
                      label:
                          '${p.policyNumber} · ${p.proposer?.fullName ?? p.plan.name}',
                    ),
                  )
                  .toList(),
              onChanged: (v) {
                if (v != null && v != _policyId) {
                  setState(() {
                    _policyId = v;
                    _installmentCount = 1;
                  });
                  _loadDueSchedule(v);
                }
              },
            ),
            const SizedBox(height: 14),
            Text(
              'Whole instalments (BR-07)',
              style: Theme.of(context)
                  .textTheme
                  .bodyMedium
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 6),
            Row(
              children: [
                NbButton(
                  label: '-',
                  fullWidth: false,
                  compact: true,
                  variant: NbButtonVariant.secondary,
                  onPressed: _installmentCount > 1
                      ? () => setState(() => _installmentCount--)
                      : null,
                ),
                Expanded(
                  child: Center(
                    child: Text(
                      selectedDue.isNotEmpty
                          ? '$_installmentCount of ${_dueSchedule.length} due instalments'
                          : '$_installmentCount × ${NbFormatters.inr(activePolicy.installmentAmount)}',
                      style: nbTabularStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ),
                NbButton(
                  label: '+',
                  fullWidth: false,
                  compact: true,
                  variant: NbButtonVariant.secondary,
                  onPressed: _installmentCount < maxCount
                      ? () => setState(() => _installmentCount++)
                      : null,
                ),
              ],
            ),
            if (_loadingSchedule) ...[
              const SizedBox(height: 10),
              const LinearProgressIndicator(),
            ] else if (selectedDue.isNotEmpty) ...[
              const SizedBox(height: 12),
              NbBreakdown(
                title: 'Instalments being settled',
                subtitle: 'Oldest unpaid schedule rows allocated first',
                initiallyExpanded: true,
                steps: selectedDue
                    .map(
                      (s) => NbBreakdownStep(
                        ruleCode: 'BR-07',
                        label: 'Instalment #${s.installmentNumber}',
                        detail: 'Due ${NbFormatters.dateLabel(s.dueDate)}',
                        value: NbFormatters.inr(s.amount),
                      ),
                    )
                    .toList(),
              ),
            ],
            const SizedBox(height: 14),
            NbCard(
              color: NbColors.paper,
              padding: const EdgeInsets.all(14),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Expanded(
                    child: Text(
                      'Total payable',
                      style: TextStyle(fontWeight: FontWeight.w800),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    NbFormatters.inr(totalAmount),
                    style: nbHeroNumberStyle(fontSize: 22),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            NbSelect<String>(
              label: 'Payment method',
              value: _paymentMethod,
              errorText: _fields['paymentMethod'],
              options: const [
                NbSelectOption(value: 'UPI', label: 'UPI'),
                NbSelectOption(value: 'CASH', label: 'Cash'),
                NbSelectOption(value: 'CHEQUE', label: 'Cheque'),
                NbSelectOption(value: 'NET_BANKING', label: 'Net Banking'),
              ],
              onChanged: (v) {
                if (v != null) setState(() => _paymentMethod = v);
              },
            ),
            const SizedBox(height: 12),
            NbTextField(
              label: _paymentMethod == 'CASH'
                  ? 'Reference number (optional for cash)'
                  : 'Reference number',
              controller: _refCtrl,
              errorText: _fields['referenceNumber'],
              validator: (v) {
                if (_paymentMethod != 'CASH' &&
                    (v == null || v.trim().isEmpty)) {
                  return 'Reference number required for $_paymentMethod';
                }
                return null;
              },
            ),
            const SizedBox(height: 18),
            NbButton(
              label: 'Record payment',
              icon: LucideIcons.check,
              variant: NbButtonVariant.mint,
              loading: _submitting,
              onPressed: () => _submit(activePolicy),
            ),
          ],
        ),
      ),
    );
  }
}
