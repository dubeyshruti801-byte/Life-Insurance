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
  int? _policyId;
  int _installmentCount = 1;
  String _paymentMethod = 'UPI';

  bool _loadingPolicies = true;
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
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = ApiException(code: 'LOAD_ERROR', message: e.toString());
      });
    } finally {
      if (mounted) setState(() => _loadingPolicies = false);
    }
  }

  int _maxCountFor(PolicySummary policy) {
    switch (policy.paymentMode.toUpperCase()) {
      case 'MONTHLY':
        return 12;
      case 'QUARTERLY':
        return 4;
      case 'HALF_YEARLY':
        return 2;
      default:
        return 2;
    }
  }

  Future<void> _submit(PolicySummary policy) async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;

    final amount = double.parse(
      (policy.installmentAmount * _installmentCount).toStringAsFixed(2),
    );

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
    final totalAmount = activePolicy.installmentAmount * _installmentCount;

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
                if (v != null) {
                  setState(() {
                    _policyId = v;
                    _installmentCount = 1;
                  });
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
                      '$_installmentCount × ${NbFormatters.inr(activePolicy.installmentAmount)}',
                      style: nbTabularStyle(
                        fontSize: 16,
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
