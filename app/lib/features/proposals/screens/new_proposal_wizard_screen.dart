import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../../quote/data/quote_models.dart';
import '../../quote/data/quote_repository.dart';
import '../data/proposal_models.dart';
import '../data/proposal_repository.dart';

class _NomineeFormEntry {
  final TextEditingController nameCtrl = TextEditingController();
  final TextEditingController shareCtrl = TextEditingController(text: '100');
  final TextEditingController appointeeNameCtrl = TextEditingController();
  final TextEditingController appointeeRelationCtrl = TextEditingController();
  String relation = 'SPOUSE';
  String dob = '1998-01-01';

  void dispose() {
    nameCtrl.dispose();
    shareCtrl.dispose();
    appointeeNameCtrl.dispose();
    appointeeRelationCtrl.dispose();
  }

  bool get isMinor {
    final parsed = DateTime.tryParse(dob);
    if (parsed == null) return false;
    final now = DateTime.now();
    int age = now.year - parsed.year;
    if (now.month < parsed.month ||
        (now.month == parsed.month && now.day < parsed.day)) {
      age--;
    }
    return age < 18;
  }
}

/// 4-step Proposal Wizard (FR-05, FR-06; Agent only on mobile).
class NewProposalWizardScreen extends ConsumerStatefulWidget {
  final Map<String, dynamic>? initialQuoteData;

  const NewProposalWizardScreen({super.key, this.initialQuoteData});

  @override
  ConsumerState<NewProposalWizardScreen> createState() =>
      _NewProposalWizardScreenState();
}

class _NewProposalWizardScreenState
    extends ConsumerState<NewProposalWizardScreen> {
  int _step = 0;

  // Step 1: Proposer
  final _step1Key = GlobalKey<FormState>();
  final _fullNameCtrl = TextEditingController();
  final _mobileCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _panCtrl = TextEditingController();
  final _addressCtrl = TextEditingController();
  final _occupationCtrl = TextEditingController();
  late String _proposerDob =
      widget.initialQuoteData?['dob']?.toString() ?? '1996-01-01';
  String _gender = 'MALE';
  late bool _tobaccoUse = widget.initialQuoteData?['tobaccoUse'] == true;

  // Step 2: Plan & Quote
  final _step2Key = GlobalKey<FormState>();
  late int? _planId = widget.initialQuoteData?['planId'] as int?;
  late final TextEditingController _sumAssuredCtrl = TextEditingController(
    text: widget.initialQuoteData?['sumAssured']?.toString() ?? '1000000',
  );
  late double _termYears =
      ((widget.initialQuoteData?['termYears'] as num?) ?? 20).toDouble();
  late String _paymentMode =
      widget.initialQuoteData?['paymentMode']?.toString() ?? 'MONTHLY';
  QuoteResult? _liveQuote;
  String? _quoteError;
  bool _quoting = false;

  // Step 3: Nominees (1-3)
  final _step3Key = GlobalKey<FormState>();
  final List<_NomineeFormEntry> _nominees = [_NomineeFormEntry()];

  // Submission
  bool _submitting = false;
  String? _submitError;
  Map<String, String> _serverFields = const {};
  ProposalSummary? _createdProposal;

  static final _panRegex = RegExp(r'^[A-Z]{5}[0-9]{4}[A-Z]$');

  @override
  void dispose() {
    _fullNameCtrl.dispose();
    _mobileCtrl.dispose();
    _emailCtrl.dispose();
    _panCtrl.dispose();
    _addressCtrl.dispose();
    _occupationCtrl.dispose();
    _sumAssuredCtrl.dispose();
    for (final n in _nominees) {
      n.dispose();
    }
    super.dispose();
  }

  double get _totalNomineeShare {
    double sum = 0;
    for (final n in _nominees) {
      sum += double.tryParse(n.shareCtrl.text.trim()) ?? 0;
    }
    return sum;
  }

  Future<void> _fetchLiveQuote(List<InsurancePlan> plans) async {
    final planId = _planId ?? (plans.isNotEmpty ? plans.first.id : null);
    if (planId == null) return;
    final sa = double.tryParse(_sumAssuredCtrl.text.trim());
    if (sa == null || sa <= 0) return;

    setState(() {
      _quoting = true;
      _quoteError = null;
    });
    try {
      final q = await ref.read(quoteRepositoryProvider).calculateQuote(
            planId: planId,
            dateOfBirth: _proposerDob,
            sumAssured: sa,
            termYears: _termYears.round(),
            paymentMode: _paymentMode,
            tobaccoUse: _tobaccoUse,
          );
      if (!mounted) return;
      setState(() => _liveQuote = q);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _liveQuote = null;
        _quoteError = e.message;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _liveQuote = null;
        _quoteError = 'Could not fetch live quote. Please try again.';
      });
    } finally {
      if (mounted) setState(() => _quoting = false);
    }
  }

  Future<void> _submitProposal(List<InsurancePlan> plans) async {
    final planId = _planId ?? (plans.isNotEmpty ? plans.first.id : null);
    if (planId == null) return;

    setState(() {
      _submitting = true;
      _submitError = null;
      _serverFields = const {};
    });

    final payload = {
      'proposer': {
        'fullName': _fullNameCtrl.text.trim(),
        'dateOfBirth': _proposerDob,
        'gender': _gender,
        'mobile': _mobileCtrl.text.trim(),
        'email': _emailCtrl.text.trim(),
        'pan': _panCtrl.text.trim().toUpperCase(),
        'address': _addressCtrl.text.trim(),
        'occupation': _occupationCtrl.text.trim(),
        'tobaccoUse': _tobaccoUse,
      },
      'planId': planId,
      'sumAssured': double.parse(_sumAssuredCtrl.text.trim()),
      'termYears': _termYears.round(),
      'paymentMode': _paymentMode,
      'nominees': _nominees
          .map(
            (n) => NomineeItem(
              fullName: n.nameCtrl.text,
              relation: n.relation,
              dateOfBirth: n.dob,
              sharePercent: double.parse(n.shareCtrl.text.trim()),
              appointeeName: n.appointeeNameCtrl.text,
              appointeeRelation: n.appointeeRelationCtrl.text,
            ).toJson(),
          )
          .toList(),
    };

    try {
      final created =
          await ref.read(proposalRepositoryProvider).createProposal(payload);
      if (!mounted) return;
      setState(() => _createdProposal = created);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _submitError = e.message;
        _serverFields = e.fields;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _submitError = 'Could not submit proposal. Please check inputs and retry.';
        _serverFields = const {};
      });
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final plansAsync = ref.watch(plansProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('New proposal')),
      body: SafeArea(
        child: plansAsync.when(
          loading: () => const Padding(
            padding: EdgeInsets.all(16),
            child: NbSkeleton(count: 3),
          ),
          error: (err, _) => Padding(
            padding: const EdgeInsets.all(16),
            child: NbErrorState(
              message: ApiException.userMessage(
                err,
                fallback: 'Could not load plans for proposal setup.',
              ),
              isOffline: err is ApiException && err.isOffline,
              onRetry: () => ref.invalidate(plansProvider),
            ),
          ),
          data: (plans) {
            if (_createdProposal != null) {
              return SingleChildScrollView(
                child: NbResponsiveContainer(
                  child: NbAnimateEntry(
                    index: 0,
                    child: NbCard(
                      color: NbColors.mint,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Icon(LucideIcons.circleCheck, size: 42),
                          const SizedBox(height: 12),
                          Text(
                            'Proposal submitted',
                            style: Theme.of(context).textTheme.headlineLarge,
                          ),
                          const SizedBox(height: 8),
                          Text(
                            _createdProposal!.proposalNumber,
                            style: nbHeroNumberStyle(fontSize: 28),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Underwriter review is next. You can track approval, first receipt, and policy issue on the proposal screen.',
                          ),
                          const SizedBox(height: 16),
                          NbButton(
                            label: 'View proposal status',
                            onPressed: () => context.go(
                              '/proposals/${_createdProposal!.id}',
                            ),
                          ),
                          const SizedBox(height: 10),
                          NbButton(
                            label: 'Back to customers & proposals',
                            variant: NbButtonVariant.secondary,
                            onPressed: () {
                              if (context.canPop()) {
                                context.pop(true);
                              } else {
                                context.go('/agent/customers');
                              }
                            },
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              );
            }

            if (plans.isEmpty) {
              return const Padding(
                padding: EdgeInsets.all(16),
                child: NbEmpty(
                  title: 'No plans available',
                  message: 'No active insurance plans were returned by the API.',
                ),
              );
            }

            _planId ??= plans.first.id;

            return SingleChildScrollView(
              child: NbResponsiveContainer(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _StepHeader(currentStep: _step),
                    const SizedBox(height: 14),
                    if (_submitError != null) ...[
                      NbErrorState(
                        message: _serverFields.isEmpty
                            ? _submitError!
                            : '$_submitError\n${_serverFields.values.join(' · ')}',
                      ),
                      if (_step == 3 &&
                          _serverFields.keys.any((k) =>
                              k.startsWith('proposer.') ||
                              k == 'mobile' ||
                              k == 'pan' ||
                              k == 'dateOfBirth')) ...[
                        const SizedBox(height: 8),
                        NbButton(
                          label: 'Fix proposer details',
                          compact: true,
                          variant: NbButtonVariant.secondary,
                          onPressed: () => setState(() => _step = 0),
                        ),
                      ] else if (_step == 3 &&
                          _serverFields.containsKey('nominees')) ...[
                        const SizedBox(height: 8),
                        NbButton(
                          label: 'Fix nominees',
                          compact: true,
                          variant: NbButtonVariant.secondary,
                          onPressed: () => setState(() => _step = 2),
                        ),
                      ],
                      const SizedBox(height: 14),
                    ],
                    NbAnimatedSwitch(
                      child: KeyedSubtree(
                        key: ValueKey('proposal-step-$_step'),
                        child: _step == 0
                            ? _buildStep1(plans)
                            : (_step == 1
                                ? _buildStep2(plans)
                                : (_step == 2
                                    ? _buildStep3()
                                    : _buildStep4(plans))),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _buildStep1(List<InsurancePlan> plans) {
    return NbCard(
      child: Form(
        key: _step1Key,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              '1. Proposer details (FR-05)',
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: 14),
            NbTextField(
              label: 'Full name',
              controller: _fullNameCtrl,
              errorText:
                  _serverFields['proposer.fullName'] ?? _serverFields['fullName'],
              validator: (v) =>
                  (v == null || v.trim().isEmpty) ? 'Enter full name' : null,
            ),
            const SizedBox(height: 12),
            NbDateField(
              label: 'Date of birth (18+ years)',
              valueIso: _proposerDob,
              firstDate: DateTime(1930, 1, 1),
              lastDate: DateTime.now(),
              errorText: _serverFields['proposer.dateOfBirth'] ??
                  _serverFields['dateOfBirth'],
              onSelected: (v) => setState(() => _proposerDob = v),
              validator: (v) {
                final dob = DateTime.tryParse(v ?? '');
                if (dob == null) return 'Select date of birth';
                final now = DateTime.now();
                int age = now.year - dob.year;
                if (now.month < dob.month ||
                    (now.month == dob.month && now.day < dob.day)) {
                  age--;
                }
                if (age < 18) return 'Proposer must be 18 or older (BR-05)';
                return null;
              },
            ),
            const SizedBox(height: 12),
            NbSelect<String>(
              label: 'Gender',
              value: _gender,
              options: const [
                NbSelectOption(value: 'MALE', label: 'Male'),
                NbSelectOption(value: 'FEMALE', label: 'Female'),
                NbSelectOption(value: 'OTHER', label: 'Other'),
              ],
              onChanged: (v) {
                if (v != null) setState(() => _gender = v);
              },
            ),
            const SizedBox(height: 12),
            NbTextField(
              label: 'Mobile (10 digits)',
              controller: _mobileCtrl,
              keyboardType: TextInputType.phone,
              inputFormatters: [
                FilteringTextInputFormatter.digitsOnly,
                LengthLimitingTextInputFormatter(10),
              ],
              errorText:
                  _serverFields['proposer.mobile'] ?? _serverFields['mobile'],
              validator: (v) => (v == null || v.trim().length != 10)
                  ? 'Enter a 10-digit mobile number'
                  : null,
            ),
            const SizedBox(height: 12),
            NbTextField(
              label: 'Email (optional)',
              controller: _emailCtrl,
              keyboardType: TextInputType.emailAddress,
              errorText:
                  _serverFields['proposer.email'] ?? _serverFields['email'],
              validator: (v) {
                final s = v?.trim() ?? '';
                if (s.isEmpty) return null;
                if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(s)) {
                  return 'Enter a valid email address';
                }
                return null;
              },
            ),
            const SizedBox(height: 12),
            NbTextField(
              label: 'PAN (e.g. ABCDE1234F)',
              controller: _panCtrl,
              textCapitalization: TextCapitalization.characters,
              inputFormatters: [LengthLimitingTextInputFormatter(10)],
              errorText: _serverFields['proposer.pan'] ?? _serverFields['pan'],
              validator: (v) {
                final pan = (v ?? '').trim().toUpperCase();
                if (!_panRegex.hasMatch(pan)) {
                  return 'PAN must match AAAAA0000A format';
                }
                return null;
              },
            ),
            const SizedBox(height: 12),
            NbTextField(
              label: 'Address',
              controller: _addressCtrl,
              maxLines: 2,
              errorText:
                  _serverFields['proposer.address'] ?? _serverFields['address'],
              validator: (v) =>
                  (v == null || v.trim().isEmpty) ? 'Enter address' : null,
            ),
            const SizedBox(height: 12),
            NbTextField(
              label: 'Occupation',
              controller: _occupationCtrl,
              errorText: _serverFields['proposer.occupation'] ??
                  _serverFields['occupation'],
              validator: (v) =>
                  (v == null || v.trim().isEmpty) ? 'Enter occupation' : null,
            ),
            const SizedBox(height: 12),
            Container(
              decoration: BoxDecoration(
                borderRadius: NbRadii.controlRadius,
                border: Border.all(
                  color: NbColors.ink,
                  width: 2.5,
                ),
              ),
              child: Material(
                color: NbColors.paper,
                borderRadius: BorderRadius.circular(13.5),
                clipBehavior: Clip.antiAlias,
                child: SwitchListTile(
                  title: const Text(
                    'Tobacco user',
                    style: TextStyle(fontWeight: FontWeight.w700),
                  ),
                  subtitle:
                      const Text('Applies +25% loading after rebate (BR-03)'),
                  value: _tobaccoUse,
                  activeTrackColor: NbColors.marigold,
                  onChanged: (v) => setState(() => _tobaccoUse = v),
                ),
              ),
            ),
            const SizedBox(height: 16),
            NbButton(
              label: 'Next: Plan & Quote',
              icon: LucideIcons.arrowRight,
              onPressed: () {
                if (_step1Key.currentState!.validate()) {
                  setState(() => _step = 1);
                  _fetchLiveQuote(plans);
                }
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStep2(List<InsurancePlan> plans) {
    final activePlan = plans.firstWhere(
      (p) => p.id == _planId,
      orElse: () => plans.first,
    );
    final minTerm = activePlan.minTerm.toDouble();
    final maxTerm = activePlan.maxTerm.toDouble();

    return NbCard(
      child: Form(
        key: _step2Key,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              '2. Plan & live quote',
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: 14),
            NbSelect<int>(
              label: 'Plan',
              value: activePlan.id,
              options: plans
                  .map(
                    (p) => NbSelectOption(
                      value: p.id,
                      label: '${p.name} (${p.planType})',
                    ),
                  )
                  .toList(),
              onChanged: (v) {
                if (v != null) {
                  final nextPlan = plans.firstWhere(
                    (p) => p.id == v,
                    orElse: () => activePlan,
                  );
                  setState(() {
                    _planId = v;
                    _termYears = _termYears.clamp(
                      nextPlan.minTerm.toDouble(),
                      nextPlan.maxTerm.toDouble(),
                    );
                    _liveQuote = null;
                    _quoteError = null;
                  });
                  _fetchLiveQuote(plans);
                }
              },
            ),
            const SizedBox(height: 12),
            NbMoneyField(
              label: 'Sum assured',
              controller: _sumAssuredCtrl,
              allowDecimal: false,
              validator: (v) {
                final val = double.tryParse(v?.trim() ?? '');
                if (val == null || val <= 0) return 'Enter sum assured';
                return null;
              },
            ),
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Term (years)',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
                NbChip(
                  status: 'ACTIVE',
                  labelOverride: '${_termYears.round()} yrs',
                  colorOverride: NbColors.marigold,
                ),
              ],
            ),
            if (maxTerm > minTerm)
              Slider(
                value: _termYears.clamp(minTerm, maxTerm),
                min: minTerm,
                max: maxTerm,
                divisions: (maxTerm - minTerm).round().clamp(1, 50),
                onChanged: (v) => setState(() => _termYears = v),
                onChangeEnd: (_) => _fetchLiveQuote(plans),
              ),
            NbSelect<String>(
              label: 'Payment mode',
              value: _paymentMode,
              options: const [
                NbSelectOption(value: 'YEARLY', label: 'Yearly'),
                NbSelectOption(value: 'HALF_YEARLY', label: 'Half-yearly'),
                NbSelectOption(value: 'QUARTERLY', label: 'Quarterly'),
                NbSelectOption(value: 'MONTHLY', label: 'Monthly'),
              ],
              onChanged: (v) {
                if (v != null) {
                  setState(() => _paymentMode = v);
                  _fetchLiveQuote(plans);
                }
              },
            ),
            const SizedBox(height: 12),
            NbButton(
              label: 'Refresh quote',
              icon: LucideIcons.calculator,
              variant: NbButtonVariant.secondary,
              loading: _quoting,
              onPressed: () => _fetchLiveQuote(plans),
            ),
            const SizedBox(height: 12),
            if (_quoteError != null) NbErrorState(message: _quoteError!),
            if (_liveQuote != null && _liveQuote!.reasons.isNotEmpty)
              NbCard(
                color: NbColors.coral,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Quote refused by underwriting rules',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 4),
                    for (final r in _liveQuote!.reasons)
                      Text(
                        '• $r',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                  ],
                ),
              ),
            if (_liveQuote != null && _liveQuote!.reasons.isEmpty)
              NbCard(
                color: NbColors.mint,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Instalment: ${NbFormatters.inr(_liveQuote!.installmentAmount)}',
                      style: nbHeroNumberStyle(fontSize: 22),
                    ),
                    Text(
                      'Annual: ${NbFormatters.inr(_liveQuote!.annualPremium)}',
                    ),
                  ],
                ),
              ),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: NbButton(
                    label: 'Back',
                    variant: NbButtonVariant.secondary,
                    onPressed: () => setState(() => _step = 0),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: NbButton(
                    label: 'Next: Nominees',
                    onPressed: () {
                      if (!_step2Key.currentState!.validate()) return;
                      if (_liveQuote != null &&
                          _liveQuote!.reasons.isNotEmpty) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(_liveQuote!.reasons.join(' · ')),
                          ),
                        );
                        return;
                      }
                      setState(() => _step = 2);
                    },
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStep3() {
    final total = _totalNomineeShare;
    final exact100 = (total - 100).abs() < 0.01;

    return Form(
      key: _step3Key,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          NbCard(
            color: exact100 ? NbColors.mint : NbColors.marigold,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Expanded(
                      child: Text(
                        'Nominee share total (BR-05)',
                        style: TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      '${total.toStringAsFixed(0)}%',
                      style: nbHeroNumberStyle(fontSize: 22),
                    ),
                  ],
                ),
                if (!exact100) ...[
                  const SizedBox(height: 6),
                  const Text(
                    'Total share across all nominees must equal 100% before proceeding.',
                    style: TextStyle(
                      color: NbColors.dangerText,
                      fontWeight: FontWeight.w700,
                      fontSize: 12.5,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 12),
          for (int i = 0; i < _nominees.length; i++) ...[
            NbCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Nominee ${i + 1}',
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                      if (_nominees.length > 1)
                        IconButton(
                          onPressed: () {
                            setState(() {
                              final removed = _nominees.removeAt(i);
                              removed.dispose();
                            });
                          },
                          icon: const Icon(LucideIcons.trash2,
                              color: NbColors.coral),
                        ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  NbTextField(
                    label: 'Nominee full name',
                    controller: _nominees[i].nameCtrl,
                    validator: (v) => (v == null || v.trim().isEmpty)
                        ? 'Enter nominee name'
                        : null,
                  ),
                  const SizedBox(height: 10),
                  NbSelect<String>(
                    label: 'Relation',
                    value: _nominees[i].relation,
                    options: const [
                      NbSelectOption(value: 'SPOUSE', label: 'Spouse'),
                      NbSelectOption(value: 'CHILD', label: 'Child'),
                      NbSelectOption(value: 'PARENT', label: 'Parent'),
                      NbSelectOption(value: 'SIBLING', label: 'Sibling'),
                      NbSelectOption(value: 'OTHER', label: 'Other'),
                    ],
                    onChanged: (v) {
                      if (v != null) setState(() => _nominees[i].relation = v);
                    },
                  ),
                  const SizedBox(height: 10),
                  NbDateField(
                    label: 'Nominee date of birth',
                    valueIso: _nominees[i].dob,
                    firstDate: DateTime(1920, 1, 1),
                    lastDate: DateTime.now(),
                    onSelected: (v) => setState(() => _nominees[i].dob = v),
                  ),
                  const SizedBox(height: 10),
                  NbTextField(
                    label: 'Share %',
                    controller: _nominees[i].shareCtrl,
                    keyboardType: TextInputType.number,
                    onChanged: (_) => setState(() {}),
                    validator: (v) {
                      final numVal = double.tryParse(v?.trim() ?? '');
                      if (numVal == null || numVal <= 0 || numVal > 100) {
                        return 'Enter share 1-100';
                      }
                      return null;
                    },
                  ),
                  if (_nominees[i].isMinor) ...[
                    const SizedBox(height: 12),
                    NbCard(
                      color: NbColors.paper,
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text(
                            'Minor nominee — appointee required (FR-06)',
                            style: TextStyle(fontWeight: FontWeight.w800),
                          ),
                          const SizedBox(height: 8),
                          NbTextField(
                            label: 'Appointee name',
                            controller: _nominees[i].appointeeNameCtrl,
                            validator: (v) => _nominees[i].isMinor &&
                                    (v == null || v.trim().isEmpty)
                                ? 'Appointee name required for minor'
                                : null,
                          ),
                          const SizedBox(height: 8),
                          NbTextField(
                            label: 'Appointee relation',
                            controller: _nominees[i].appointeeRelationCtrl,
                            validator: (v) => _nominees[i].isMinor &&
                                    (v == null || v.trim().isEmpty)
                                ? 'Appointee relation required'
                                : null,
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 12),
          ],
          if (_nominees.length < 3)
            NbButton(
              label: 'Add nominee (${_nominees.length}/3)',
              icon: LucideIcons.userPlus,
              variant: NbButtonVariant.secondary,
              onPressed: () {
                setState(() {
                  final entry = _NomineeFormEntry();
                  entry.shareCtrl.text = '0';
                  _nominees.add(entry);
                });
              },
            ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: NbButton(
                  label: 'Back',
                  variant: NbButtonVariant.secondary,
                  onPressed: () => setState(() => _step = 1),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: NbButton(
                  label: 'Next: Review',
                  onPressed: () {
                    if (!_step3Key.currentState!.validate()) return;
                    if (!exact100) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(
                            'Nominee shares must add up to 100% (currently ${total.toStringAsFixed(0)}%)',
                          ),
                        ),
                      );
                      return;
                    }
                    setState(() => _step = 3);
                  },
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildStep4(List<InsurancePlan> plans) {
    final plan = plans.firstWhere(
      (p) => p.id == _planId,
      orElse: () => plans.first,
    );

    return NbCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            '4. Review & submit',
            style: Theme.of(context).textTheme.headlineMedium,
          ),
          const SizedBox(height: 12),
          Text('Proposer: ${_fullNameCtrl.text.trim()} (${_panCtrl.text.trim().toUpperCase()})'),
          Text('Mobile: ${_mobileCtrl.text.trim()} · DOB: $_proposerDob'),
          const Divider(),
          Text('Plan: ${plan.name} (${plan.planType})'),
          Text(
            'Cover: ${NbFormatters.inrCompact(double.tryParse(_sumAssuredCtrl.text.trim()))} · ${_termYears.round()} yrs · ${NbFormatters.humanizeEnum(_paymentMode)}',
          ),
          if (_liveQuote != null)
            Text(
              'Quoted instalment: ${NbFormatters.inr(_liveQuote!.installmentAmount)}',
              style: const TextStyle(fontWeight: FontWeight.w800),
            ),
          const Divider(),
          Text(
            'Nominees (${_nominees.length}):',
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
          for (final n in _nominees)
            Text(
              '• ${n.nameCtrl.text.trim()} (${n.relation}) — ${n.shareCtrl.text.trim()}%'
              '${n.isMinor ? ' [Appointee: ${n.appointeeNameCtrl.text.trim()}]' : ''}',
            ),
          const SizedBox(height: 18),
          Row(
            children: [
              Expanded(
                child: NbButton(
                  label: 'Back',
                  variant: NbButtonVariant.secondary,
                  onPressed: () => setState(() => _step = 2),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: NbButton(
                  label: 'Submit proposal',
                  icon: LucideIcons.check,
                  loading: _submitting,
                  onPressed: () => _submitProposal(plans),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _StepHeader extends StatelessWidget {
  final int currentStep;

  const _StepHeader({required this.currentStep});

  @override
  Widget build(BuildContext context) {
    const labels = ['Info', 'Quote', 'Nominee', 'Review'];
    return Row(
      children: List.generate(labels.length, (i) {
        final active = i == currentStep;
        final done = i < currentStep;
        return Expanded(
          child: Container(
            margin: EdgeInsets.only(right: i == labels.length - 1 ? 0 : 6),
            padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 4),
            decoration: BoxDecoration(
              color: done
                  ? NbColors.mint
                  : (active ? NbColors.marigold : NbColors.surface),
              borderRadius: NbRadii.controlRadius,
              border: Border.all(color: NbColors.ink, width: 2.5),
            ),
            child: Text(
              '${i + 1}. ${labels[i]}',
              textAlign: TextAlign.center,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
        );
      }),
    );
  }
}
