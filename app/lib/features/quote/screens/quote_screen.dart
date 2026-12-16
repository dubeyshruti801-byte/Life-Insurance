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
import '../data/quote_models.dart';
import '../data/quote_repository.dart';

class QuoteScreen extends ConsumerStatefulWidget {
  final bool isPublic;
  final bool embedded;

  const QuoteScreen({
    super.key,
    this.isPublic = false,
    this.embedded = false,
  });

  @override
  ConsumerState<QuoteScreen> createState() => _QuoteScreenState();
}

class _QuoteScreenState extends ConsumerState<QuoteScreen> {
  final _formKey = GlobalKey<FormState>();
  final _sumAssuredCtrl = TextEditingController(text: '1000000');
  int? _planId;
  String _dob = '1996-01-01';
  double _termYears = 20;
  String _paymentMode = 'MONTHLY';
  bool _tobaccoUse = false;

  bool _calculating = false;
  QuoteResult? _quote;
  String? _errorMessage;
  bool _isOffline = false;
  Map<String, String> _fieldErrors = const {};

  static const _modes = [
    ('YEARLY', 'Yearly'),
    ('HALF_YEARLY', 'Half-yearly'),
    ('QUARTERLY', 'Quarterly'),
    ('MONTHLY', 'Monthly'),
  ];

  @override
  void dispose() {
    _sumAssuredCtrl.dispose();
    super.dispose();
  }

  Future<void> _calculate(List<InsurancePlan> plans) async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;
    final selectedPlanId = _planId ?? (plans.isNotEmpty ? plans.first.id : null);
    if (selectedPlanId == null) return;

    setState(() {
      _calculating = true;
      _errorMessage = null;
      _isOffline = false;
      _fieldErrors = const {};
    });

    try {
      final result = await ref.read(quoteRepositoryProvider).calculateQuote(
            planId: selectedPlanId,
            dateOfBirth: _dob,
            sumAssured: double.parse(_sumAssuredCtrl.text.trim()),
            termYears: _termYears.round(),
            paymentMode: _paymentMode,
            tobaccoUse: _tobaccoUse,
            isPublic: widget.isPublic,
          );
      if (!mounted) return;
      setState(() => _quote = result);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _quote = null;
        _errorMessage = e.message;
        _isOffline = e.isOffline;
        _fieldErrors = e.fields;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _quote = null;
        _errorMessage = 'Could not calculate quote. Please try again.';
        _isOffline = false;
        _fieldErrors = const {};
      });
    } finally {
      if (mounted) setState(() => _calculating = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final plansAsync =
        ref.watch(widget.isPublic ? publicPlansProvider : plansProvider);
    final user = ref.watch(authProvider).user;

    final body = RefreshIndicator(
      onRefresh: () async {
        ref.invalidate(widget.isPublic ? publicPlansProvider : plansProvider);
      },
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: NbResponsiveContainer(
          child: plansAsync.when(
            loading: () => const NbSkeleton(count: 3, height: 100),
            error: (err, _) => NbErrorState(
              message: ApiException.userMessage(
                err,
                fallback: 'Could not load insurance plans. Please try again.',
              ),
              isOffline: err is ApiException && err.isOffline,
              onRetry: () => ref.invalidate(
                widget.isPublic ? publicPlansProvider : plansProvider,
              ),
            ),
            data: (plans) {
              if (plans.isEmpty) {
                return const NbEmpty(
                  title: 'No active plans',
                  message: 'Ask Admin to activate an insurance plan first.',
                );
              }
              final activePlan = plans.firstWhere(
                (p) => p.id == _planId,
                orElse: () => plans.first,
              );
              _planId ??= activePlan.id;
              final minTerm = activePlan.minTerm.toDouble();
              final maxTerm = activePlan.maxTerm.toDouble();
              if (_termYears < minTerm || _termYears > maxTerm) {
                _termYears = minTerm;
              }

              return Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    NbCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(
                            'Premium calculator',
                            style: Theme.of(context).textTheme.headlineMedium,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Calculated directly by the backend engine.',
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                          const SizedBox(height: 16),
                          NbSelect<int>(
                            label: 'Insurance plan',
                            value: activePlan.id,
                            errorText: _fieldErrors['planId'],
                            options: plans
                                .map(
                                  (p) => NbSelectOption<int>(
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
                                  _quote = null;
                                  _errorMessage = null;
                                  _fieldErrors = const {};
                                });
                              }
                            },
                          ),
                          const SizedBox(height: 12),
                          NbDateField(
                            label: 'Date of birth',
                            valueIso: _dob,
                            firstDate: DateTime(1930, 1, 1),
                            lastDate: DateTime.now(),
                            errorText: _fieldErrors['dateOfBirth'],
                            onSelected: (iso) => setState(() => _dob = iso),
                            validator: (v) => (v == null || v.isEmpty)
                                ? 'Select date of birth'
                                : null,
                          ),
                          const SizedBox(height: 12),
                          NbMoneyField(
                            label: 'Sum assured',
                            controller: _sumAssuredCtrl,
                            allowDecimal: false,
                            errorText: _fieldErrors['sumAssured'],
                            helperText:
                                '${NbFormatters.inrCompact(activePlan.minSumAssured)} to ${NbFormatters.inrCompact(activePlan.maxSumAssured)} in steps of ${NbFormatters.inrCompact(activePlan.sumAssuredStep)}',
                            validator: (v) {
                              final numVal = double.tryParse(v?.trim() ?? '');
                              if (numVal == null || numVal <= 0) {
                                return 'Enter a valid sum assured';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 14),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                'Policy term',
                                style: Theme.of(context)
                                    .textTheme
                                    .bodyMedium
                                    ?.copyWith(fontWeight: FontWeight.w700),
                              ),
                              NbChip(
                                status: 'ACTIVE',
                                labelOverride: '${_termYears.round()} years',
                                colorOverride: NbColors.marigold,
                              ),
                            ],
                          ),
                          if (maxTerm > minTerm)
                            Slider(
                              value: _termYears.clamp(minTerm, maxTerm),
                              min: minTerm,
                              max: maxTerm,
                              divisions: (maxTerm - minTerm)
                                  .round()
                                  .clamp(1, 50)
                                  .toInt(),
                              activeColor: NbColors.cobalt,
                              label: '${_termYears.round()} years',
                              onChanged: (v) => setState(() => _termYears = v),
                            )
                          else
                            Padding(
                              padding: const EdgeInsets.symmetric(vertical: 8),
                              child: Text(
                                'Fixed ${minTerm.round()}-year plan term',
                                style: Theme.of(context).textTheme.bodySmall,
                              ),
                            ),
                          const SizedBox(height: 8),
                          Text(
                            'Payment mode',
                            style: Theme.of(context)
                                .textTheme
                                .bodyMedium
                                ?.copyWith(fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: _modes.map((m) {
                              final selected = _paymentMode == m.$1;
                              return ChoiceChip(
                                label: Text(m.$2),
                                selected: selected,
                                selectedColor: NbColors.marigold,
                                backgroundColor: NbColors.surface,
                                side: const BorderSide(
                                  color: NbColors.ink,
                                  width: 2.5,
                                ),
                                labelStyle: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  color: NbColors.ink,
                                ),
                                onSelected: (_) =>
                                    setState(() => _paymentMode = m.$1),
                              );
                            }).toList(),
                          ),
                          const SizedBox(height: 14),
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
                                    const Text('Adds +25% after rebate (BR-03)'),
                                value: _tobaccoUse,
                                activeTrackColor: NbColors.marigold,
                                onChanged: (v) =>
                                    setState(() => _tobaccoUse = v),
                              ),
                            ),
                          ),
                          const SizedBox(height: 18),
                          NbButton(
                            label: 'Calculate premium',
                            icon: LucideIcons.calculator,
                            loading: _calculating,
                            onPressed: () => _calculate(plans),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    if (_errorMessage != null)
                      NbAnimateEntry(
                        index: 0,
                        child: NbErrorState(
                          message: _errorMessage!,
                          isOffline: _isOffline,
                          onRetry: () => _calculate(plans),
                        ),
                      ),
                    NbAnimatedSwitch(
                      child: _quote == null
                          ? const SizedBox.shrink(key: ValueKey('no-quote'))
                          : (_quote!.reasons.isNotEmpty
                              ? NbCard(
                                  key: ValueKey(
                                    'quote-refused-${_quote!.reasons.join('|')}',
                                  ),
                                  color: NbColors.coral,
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.stretch,
                                    children: [
                                      Row(
                                        mainAxisAlignment:
                                            MainAxisAlignment.spaceBetween,
                                        children: [
                                          Expanded(
                                            child: Text(
                                              'Quote refused (underwriting limits)',
                                              style: Theme.of(context)
                                                  .textTheme
                                                  .titleLarge,
                                            ),
                                          ),
                                          const SizedBox(width: 8),
                                          NbChip(
                                            status: 'LAPSED',
                                            labelOverride: 'Age ${_quote!.age}',
                                            colorOverride: NbColors.surface,
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 8),
                                      for (final reason in _quote!.reasons)
                                        Padding(
                                          padding: const EdgeInsets.only(
                                            bottom: 4,
                                          ),
                                          child: Text(
                                            '• $reason',
                                            style: const TextStyle(
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                        ),
                                      const SizedBox(height: 6),
                                      Text(
                                        'Adjust date of birth, term, or sum assured to satisfy plan limits (BR-01 – BR-03).',
                                        style: Theme.of(context)
                                            .textTheme
                                            .bodySmall
                                            ?.copyWith(color: NbColors.ink),
                                      ),
                                    ],
                                  ),
                                )
                              : Column(
                                  key: ValueKey(
                                    'quote-${_quote!.installmentAmount}-${_quote!.annualPremium}',
                                  ),
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
                                  children: [
                                    NbCard(
                                      color: NbColors.mint,
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.stretch,
                                        children: [
                                          Row(
                                            mainAxisAlignment:
                                                MainAxisAlignment.spaceBetween,
                                            children: [
                                              Expanded(
                                                child: Text(
                                                  'Quoted instalment',
                                                  style: Theme.of(context)
                                                      .textTheme
                                                      .titleMedium,
                                                ),
                                              ),
                                              const SizedBox(width: 8),
                                              NbChip(
                                                status: 'IN_FORCE',
                                                labelOverride:
                                                    'Age ${_quote!.age}',
                                                colorOverride: NbColors.surface,
                                              ),
                                            ],
                                          ),
                                          const SizedBox(height: 6),
                                          Text(
                                            NbFormatters.inr(
                                                _quote!.installmentAmount),
                                            style:
                                                nbHeroNumberStyle(fontSize: 32),
                                          ),
                                          const SizedBox(height: 4),
                                          Text(
                                            'Annual premium: ${NbFormatters.inr(_quote!.annualPremium)} (${_quote!.installmentsPerYear}× / year)',
                                            style: nbTabularStyle(
                                              fontSize: 14,
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                          if (user != null && user.isAgent) ...[
                                            const SizedBox(height: 14),
                                            NbButton(
                                              label:
                                                  'Start proposal with this quote',
                                              icon: LucideIcons.filePlus,
                                              variant: NbButtonVariant.primary,
                                              onPressed: () => context.push(
                                                '/proposals/new',
                                                extra: {
                                                  'planId': activePlan.id,
                                                  'sumAssured': _sumAssuredCtrl
                                                      .text
                                                      .trim(),
                                                  'termYears':
                                                      _termYears.round(),
                                                  'paymentMode': _paymentMode,
                                                  'dob': _dob,
                                                  'tobaccoUse': _tobaccoUse,
                                                },
                                              ),
                                            ),
                                          ],
                                        ],
                                      ),
                                    ),
                                    const SizedBox(height: 12),
                                    NbBreakdown(
                                      title: 'Show your working',
                                      subtitle:
                                          'BR-01 to BR-04 calculation steps',
                                      steps: _quote!.breakdownSteps,
                                      initiallyExpanded: true,
                                    ),
                                  ],
                                )),
                    ),
                  ],
                ),
              );
            },
          ),
        ),
      ),
    );

    if (widget.embedded) return body;
    return Scaffold(
      appBar: AppBar(title: const Text('Quick quote')),
      body: SafeArea(child: body),
    );
  }
}
