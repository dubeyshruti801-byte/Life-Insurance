import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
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
import '../widgets/life_line_painter.dart';

class LandingScreen extends ConsumerStatefulWidget {
  const LandingScreen({super.key});

  @override
  ConsumerState<LandingScreen> createState() => _LandingScreenState();
}

class _LandingScreenState extends ConsumerState<LandingScreen> {
  final _scrollCtrl = ScrollController();

  final _sec1Key = GlobalKey();
  final _sec2Key = GlobalKey();
  final _sec3Key = GlobalKey();
  final _sec4Key = GlobalKey();
  final _sec5Key = GlobalKey();
  final _sec6Key = GlobalKey();
  final _sec7Key = GlobalKey();
  final _sec8Key = GlobalKey();

  double _scrollProgress = 0.0;
  double _roadProgress = 0.08;
  int _activeMilestone = 0;

  // Section 1: Live Public Quote state (/plans/public + /quotes/public)
  int? _selectedPlanId;
  String _dob = '1996-01-01';
  final _saCtrl = TextEditingController(text: '1000000');
  int _termYears = 20;
  String _paymentMode = 'YEARLY';
  bool _tobaccoUse = false;
  bool _quoting = false;
  QuoteResult? _quoteResult;
  ApiException? _quoteError;

  // Section 3: Interactive grace / lapse / revival slider
  int _daysOverdue = 10;
  bool _monthlyGraceMode = false;
  bool _threePlusYearsPaid = false;

  // Section 6: Role tabs
  int _selectedRoleIdx = 0;

  // Section 8: FAQ accordion
  int? _openFaqIdx = 0;

  @override
  void initState() {
    super.initState();
    _scrollCtrl.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollCtrl.removeListener(_onScroll);
    _scrollCtrl.dispose();
    _saCtrl.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (!_scrollCtrl.hasClients) return;
    final max = _scrollCtrl.position.maxScrollExtent;
    final offset = _scrollCtrl.offset;
    final overall = max > 0 ? (offset / max).clamp(0.0, 1.0) : 0.0;
    // Camera moves along the 6-milestone Life Line road through sections 1–3
    final roadEnd = max > 0 ? (max * 0.42).clamp(240.0, max) : 400.0;
    final road = (offset / roadEnd).clamp(0.0, 1.0);
    final milestone = (road * (kLifeLineMilestones.length - 1)).round().clamp(
          0,
          kLifeLineMilestones.length - 1,
        );
    if ((overall - _scrollProgress).abs() > 0.01 ||
        (road - _roadProgress).abs() > 0.01 ||
        milestone != _activeMilestone) {
      setState(() {
        _scrollProgress = overall;
        _roadProgress = road;
        _activeMilestone = milestone;
      });
    }
  }

  void _scrollToSection(GlobalKey key) {
    final ctx = key.currentContext;
    if (ctx == null) return;
    Scrollable.ensureVisible(
      ctx,
      duration: const Duration(milliseconds: 350),
      curve: Curves.easeOutCubic,
      alignment: 0.02,
    );
  }

  Future<void> _calculatePublicQuote(List<InsurancePlan> plans) async {
    FocusScope.of(context).unfocus();
    if (plans.isEmpty) {
      setState(() {
        _quoteError = const ApiException(
          code: 'NO_PLANS',
          message: 'No active public plans available yet.',
        );
      });
      return;
    }
    final plan = plans.firstWhere(
      (p) => p.id == _selectedPlanId,
      orElse: () => plans.first,
    );
    final sa = double.tryParse(_saCtrl.text.replaceAll(',', '').trim());
    if (sa == null || sa <= 0) {
      setState(() {
        _quoteError = const ApiException(
          code: 'VALIDATION_ERROR',
          message: 'Enter a valid sum assured amount.',
        );
      });
      return;
    }

    final clampedTerm = _termYears.clamp(plan.minTerm, plan.maxTerm);

    setState(() {
      _termYears = clampedTerm;
      _quoting = true;
      _quoteError = null;
      _quoteResult = null;
    });

    try {
      final result = await ref.read(quoteRepositoryProvider).calculateQuote(
            planId: plan.id,
            dateOfBirth: _dob,
            sumAssured: sa,
            termYears: clampedTerm,
            paymentMode: _paymentMode,
            tobaccoUse: _tobaccoUse,
            isPublic: true,
          );
      if (!mounted) return;
      setState(() => _quoteResult = result);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _quoteError = e);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _quoteError = const ApiException(
          code: 'QUOTE_ERROR',
          message: 'Could not calculate live quote. Please try again.',
        );
      });
    } finally {
      if (mounted) setState(() => _quoting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final plansAsync = ref.watch(publicPlansProvider);
    final reducedMotion = MediaQuery.of(context).disableAnimations;

    return Scaffold(
      backgroundColor: NbColors.paper,
      body: SafeArea(
        child: Column(
          children: [
            _buildStickyNavbar(context),
            LinearProgressIndicator(
              value: _scrollProgress,
              minHeight: 4,
              backgroundColor: NbColors.creamAlt,
              valueColor: const AlwaysStoppedAnimation<Color>(NbColors.cobalt),
            ),
            Expanded(
              child: RefreshIndicator(
                onRefresh: () async => ref.invalidate(publicPlansProvider),
                child: SingleChildScrollView(
                  controller: _scrollCtrl,
                  physics: const AlwaysScrollableScrollPhysics(),
                  child: NbResponsiveContainer(
                    padding: const EdgeInsets.symmetric(
                      horizontal: NbSpacing.md,
                      vertical: NbSpacing.md,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        _wrapSection(
                          reducedMotion,
                          0,
                          KeyedSubtree(
                            key: _sec1Key,
                            child: _buildSection1HeroAndQuote(
                              context,
                              plansAsync,
                            ),
                          ),
                        ),
                        const SizedBox(height: 22),
                        _wrapSection(
                          reducedMotion,
                          1,
                          KeyedSubtree(
                            key: _sec2Key,
                            child: _buildSection2Milestones(context),
                          ),
                        ),
                        const SizedBox(height: 22),
                        _wrapSection(
                          reducedMotion,
                          2,
                          KeyedSubtree(
                            key: _sec3Key,
                            child: _buildSection3GraceSlider(context),
                          ),
                        ),
                        const SizedBox(height: 22),
                        _wrapSection(
                          reducedMotion,
                          3,
                          KeyedSubtree(
                            key: _sec4Key,
                            child: _buildSection4LivePlans(context, plansAsync),
                          ),
                        ),
                        const SizedBox(height: 22),
                        _wrapSection(
                          reducedMotion,
                          4,
                          KeyedSubtree(
                            key: _sec5Key,
                            child: _buildSection5RulesBreakdown(context),
                          ),
                        ),
                        const SizedBox(height: 22),
                        _wrapSection(
                          reducedMotion,
                          5,
                          KeyedSubtree(
                            key: _sec6Key,
                            child: _buildSection6SixRoles(context),
                          ),
                        ),
                        const SizedBox(height: 22),
                        _wrapSection(
                          reducedMotion,
                          6,
                          KeyedSubtree(
                            key: _sec7Key,
                            child: _buildSection7WebMobileSecurity(context),
                          ),
                        ),
                        const SizedBox(height: 22),
                        _wrapSection(
                          reducedMotion,
                          7,
                          KeyedSubtree(
                            key: _sec8Key,
                            child: _buildSection8FaqAndFooter(context),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _wrapSection(bool reducedMotion, int idx, Widget child) {
    if (reducedMotion) return child;
    return child
        .animate()
        .fadeIn(
          duration: const Duration(milliseconds: 240),
          delay: Duration(milliseconds: (idx * 30).clamp(0, 180)),
        )
        .slideY(begin: 0.03, end: 0, duration: const Duration(milliseconds: 240));
  }

  Widget _buildStickyNavbar(BuildContext context) {
    final width = MediaQuery.of(context).size.width;
    final compact = width < 680;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: const BoxDecoration(
        color: NbColors.creamAlt,
        border: Border(
          bottom: BorderSide(
            color: NbColors.ink,
            width: NbSpacing.borderWidth,
          ),
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: NbColors.marigold,
              shape: BoxShape.circle,
              border: Border.all(color: NbColors.ink, width: 2.5),
            ),
            alignment: Alignment.center,
            child: const Text(
              'LI',
              style: TextStyle(
                fontWeight: FontWeight.w900,
                fontSize: 13,
                color: NbColors.ink,
              ),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              'LifeGuard',
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.titleLarge,
            ),
          ),
          PopupMenuButton<GlobalKey>(
            tooltip: 'Jump to section',
            onSelected: _scrollToSection,
            itemBuilder: (_) => [
              PopupMenuItem(value: _sec1Key, child: const Text('1. Hero & live quote')),
              PopupMenuItem(value: _sec2Key, child: const Text('2. How a policy lives')),
              PopupMenuItem(value: _sec3Key, child: const Text('3. Grace & revival slider')),
              PopupMenuItem(value: _sec4Key, child: const Text('4. Live plans')),
              PopupMenuItem(value: _sec5Key, child: const Text('5. Premium rules explained')),
              PopupMenuItem(value: _sec6Key, child: const Text('6. Built for six roles')),
              PopupMenuItem(value: _sec7Key, child: const Text('7. Web, mobile & security')),
              PopupMenuItem(value: _sec8Key, child: const Text('8. FAQ & get started')),
            ],
            child: Container(
              constraints: const BoxConstraints(minHeight: 40),
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              decoration: BoxDecoration(
                color: NbColors.sky,
                borderRadius: NbRadii.controlRadius,
                border: Border.all(color: NbColors.ink, width: 2.5),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(LucideIcons.compass, size: 15, color: NbColors.ink),
                  if (width >= 380) ...[
                    const SizedBox(width: 4),
                    const Text(
                      'Sections',
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w800,
                        color: NbColors.ink,
                      ),
                    ),
                  ],
                  const Icon(LucideIcons.chevronDown, size: 14, color: NbColors.ink),
                ],
              ),
            ),
          ),
          if (!compact) ...[
            const SizedBox(width: 8),
            NbButton(
              label: 'Request access',
              compact: true,
              fullWidth: false,
              variant: NbButtonVariant.secondary,
              onPressed: () => context.push('/register'),
            ),
          ],
          const SizedBox(width: 8),
          NbButton(
            label: 'Sign in',
            compact: true,
            fullWidth: false,
            onPressed: () => context.push('/login'),
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // SECTION 1: Hero + 3D Life Line + Live Public Quote Widget (/quotes/public)
  // ---------------------------------------------------------------------------
  Widget _buildSection1HeroAndQuote(
    BuildContext context,
    AsyncValue<List<InsurancePlan>> plansAsync,
  ) {
    final plans = plansAsync.value ?? const <InsurancePlan>[];
    final activePlan = plans.isEmpty
        ? null
        : plans.firstWhere(
            (p) => p.id == _selectedPlanId,
            orElse: () => plans.first,
          );
    final minTerm = activePlan?.minTerm ?? 5;
    final maxTerm = activePlan?.maxTerm ?? 30;
    final clampedTerm = _termYears.clamp(minTerm, maxTerm);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        NbCard(
          color: NbColors.peach,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  const NbChip(
                    status: 'ACTIVE',
                    labelOverride: 'Policy Lifecycle System',
                    colorOverride: NbColors.lemon,
                    icon: LucideIcons.sparkles,
                  ),
                  NbChip(
                    status: 'ACTIVE',
                    labelOverride: '10–30 Years',
                    colorOverride: NbColors.aqua,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Text(
                'Life insurance managed cleanly from quote to payout.',
                style: Theme.of(context).textTheme.displayMedium,
              ),
              const SizedBox(height: 8),
              Text(
                'Server-calculated quotes, 4-step proposals, FIFO receipts, grace & revival rules, 80% policy loans, and nominee-split claims — synced identically on Web & Mobile.',
                style: Theme.of(context).textTheme.bodyLarge,
              ),
              const SizedBox(height: 14),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  NbButton(
                    label: 'Sign in to account',
                    icon: LucideIcons.logIn,
                    compact: true,
                    fullWidth: false,
                    onPressed: () => context.push('/login'),
                  ),
                  NbButton(
                    label: 'Request access',
                    icon: LucideIcons.userPlus,
                    compact: true,
                    fullWidth: false,
                    variant: NbButtonVariant.secondary,
                    onPressed: () => context.push('/register'),
                  ),
                  NbButton(
                    label: 'Explore lifecycle',
                    icon: LucideIcons.arrowDown,
                    compact: true,
                    fullWidth: false,
                    variant: NbButtonVariant.accent,
                    onPressed: () => _scrollToSection(_sec2Key),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        LifeLineRoadWidget(
          progress: _roadProgress,
          activeIndex: _activeMilestone,
          onMilestoneTap: (idx) {
            setState(() {
              _activeMilestone = idx;
              _roadProgress = idx / (kLifeLineMilestones.length - 1);
            });
            _scrollToSection(_sec2Key);
          },
        ),
        const SizedBox(height: 14),
        NbCard(
          color: NbColors.surface,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: NbColors.sky,
                  borderRadius: NbRadii.controlRadius,
                  border: Border.all(color: NbColors.ink, width: 2.5),
                ),
                child: Row(
                  children: [
                    const Icon(LucideIcons.calculator, color: NbColors.ink),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Live instant premium calculator',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          Text(
                            'Real-time server calculation with complete rule breakdown.',
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              plansAsync.when(
                loading: () => const NbSkeleton(count: 2),
                error: (err, _) {
                  final apiErr = err is ApiException ? err : null;
                  final msg = apiErr?.isNotImplemented == true
                      ? 'Plans service is temporarily unavailable. Verify backend setup and retry.'
                      : (apiErr?.message ?? 'Could not load public plans.');
                  return _ApiStatusBanner(
                    title: 'Public plans unavailable',
                    message: msg,
                    color: NbColors.apricot,
                    onRetry: () => ref.invalidate(publicPlansProvider),
                  );
                },
                data: (loadedPlans) {
                  if (loadedPlans.isEmpty) {
                    return _ApiStatusBanner(
                      title: 'No active plans yet',
                      message: 'Seed plans in backend DB to quote live.',
                      color: NbColors.lemon,
                      onRetry: () => ref.invalidate(publicPlansProvider),
                    );
                  }
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      NbSelect<int>(
                        label: 'Choose plan',
                        value: activePlan!.id,
                        options: loadedPlans
                            .map(
                              (p) => NbSelectOption<int>(
                                value: p.id,
                                label: '${p.name} (${p.planType})',
                              ),
                            )
                            .toList(),
                        onChanged: (v) {
                          if (v != null) {
                            final nextPlan = loadedPlans.firstWhere(
                              (p) => p.id == v,
                              orElse: () => activePlan,
                            );
                            setState(() {
                              _selectedPlanId = v;
                              _termYears = _termYears.clamp(
                                nextPlan.minTerm,
                                nextPlan.maxTerm,
                              );
                              _quoteResult = null;
                              _quoteError = null;
                            });
                          }
                        },
                      ),
                      const SizedBox(height: 12),
                      LayoutBuilder(
                        builder: (context, c) {
                          final wide = c.maxWidth >= 560;
                          final dobWidget = NbDateField(
                            label: 'Date of birth',
                            valueIso: _dob,
                            lastDate: DateTime.now(),
                            onSelected: (v) => setState(() => _dob = v),
                          );
                          final saWidget = NbMoneyField(
                            label: 'Sum assured (₹)',
                            controller: _saCtrl,
                          );
                          if (wide) {
                            return Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Expanded(child: dobWidget),
                                const SizedBox(width: 12),
                                Expanded(child: saWidget),
                              ],
                            );
                          }
                          return Column(
                            children: [
                              dobWidget,
                              const SizedBox(height: 12),
                              saWidget,
                            ],
                          );
                        },
                      ),
                      const SizedBox(height: 12),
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
                            labelOverride: '$clampedTerm years',
                            colorOverride: NbColors.marigold,
                          ),
                        ],
                      ),
                      if (maxTerm > minTerm)
                        Slider(
                          value: clampedTerm.toDouble(),
                          min: minTerm.toDouble(),
                          max: maxTerm.toDouble(),
                          divisions: (maxTerm - minTerm).clamp(1, 30),
                          activeColor: NbColors.cobalt,
                          onChanged: (v) =>
                              setState(() => _termYears = v.round()),
                        ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: ['YEARLY', 'HALF_YEARLY', 'QUARTERLY', 'MONTHLY']
                            .map((m) {
                          final sel = _paymentMode == m;
                          return ChoiceChip(
                            label: Text(NbFormatters.humanizeEnum(m)),
                            selected: sel,
                            onSelected: (_) => setState(() => _paymentMode = m),
                            selectedColor: NbColors.mint,
                            backgroundColor: NbColors.subtleSurface,
                            labelStyle: const TextStyle(
                              fontWeight: FontWeight.w700,
                              color: NbColors.ink,
                            ),
                            side: const BorderSide(color: NbColors.ink, width: 2),
                          );
                        }).toList(),
                      ),
                      const SizedBox(height: 10),
                      SwitchListTile.adaptive(
                        contentPadding: EdgeInsets.zero,
                        title: Text(
                          'Tobacco consumer (+25% risk load)',
                          style: Theme.of(context)
                              .textTheme
                              .bodyMedium
                              ?.copyWith(fontWeight: FontWeight.w700),
                        ),
                        value: _tobaccoUse,
                        onChanged: (v) => setState(() => _tobaccoUse = v),
                      ),
                      const SizedBox(height: 10),
                      NbButton(
                        label: 'Calculate live quote',
                        icon: LucideIcons.sparkles,
                        loading: _quoting,
                        onPressed: () => _calculatePublicQuote(loadedPlans),
                      ),
                      if (_quoteError != null) ...[
                        const SizedBox(height: 12),
                        _ApiStatusBanner(
                          title: 'Could not calculate quote',
                          message: _quoteError!.message,
                          color: NbColors.coral,
                        ),
                      ],
                      if (_quoteResult != null) ...[
                        const SizedBox(height: 14),
                        _buildLiveQuoteResultCard(_quoteResult!),
                      ],
                    ],
                  );
                },
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildLiveQuoteResultCard(QuoteResult res) {
    if (res.reasons.isNotEmpty) {
      return NbCard(
        color: NbColors.coral,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Quote eligibility notice',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 6),
            for (final r in res.reasons) Text('• $r'),
          ],
        ),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        NbCard(
          color: NbColors.mint,
          child: LayoutBuilder(
            builder: (context, c) {
              return Wrap(
                spacing: 18,
                runSpacing: 12,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Annual premium',
                        style: TextStyle(fontWeight: FontWeight.w700),
                      ),
                      Text(
                        NbFormatters.inr(res.annualPremium),
                        style: nbHeroNumberStyle(fontSize: 22),
                      ),
                    ],
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Per ${NbFormatters.humanizeEnum(_paymentMode)}',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      Text(
                        NbFormatters.inr(res.installmentAmount),
                        style: nbHeroNumberStyle(fontSize: 22),
                      ),
                    ],
                  ),
                ],
              );
            },
          ),
        ),
        const SizedBox(height: 10),
        NbBreakdown(
          title: 'Show server calculation steps',
          subtitle: 'Live response from backend rules BR-01 to BR-04',
          steps: res.breakdownSteps,
          initiallyExpanded: true,
        ),
      ],
    );
  }

  // ---------------------------------------------------------------------------
  // SECTION 2: How a policy lives (6 milestones synced to Life Line)
  // ---------------------------------------------------------------------------
  Widget _buildSection2Milestones(BuildContext context) {
    const details = [
      (
        '1. Quote & Eligibility',
        'BR-01..04 · Age 18–55, maturity ≤ 75, high-SA rebate & tobacco check.',
        LucideIcons.calculator,
        NbColors.lemon,
      ),
      (
        '2. Proposal & Nominees',
        'BR-05 · PAN/mobile checks, 1–3 nominees summing strictly to 100%.',
        LucideIcons.users,
        NbColors.sage,
      ),
      (
        '3. First Receipt & Issue',
        'BR-06 · Cashier records payment; Underwriter idempotently creates schedule.',
        LucideIcons.fileCheck,
        NbColors.sky,
      ),
      (
        '4. Collection & Grace',
        'BR-07 · Whole-instalment FIFO settlement and 15/30-day grace protection.',
        LucideIcons.wallet,
        NbColors.mint,
      ),
      (
        '5. Loan, Surrender & Revival',
        'BR-08, 12, 13 · Revive lapsed plans, 80% loans @ 10% p.a., GSV/SSV surrender.',
        LucideIcons.landmark,
        NbColors.peach,
      ),
      (
        '6. Maturity & Death Claim',
        'BR-10, 14..16 · On-time bonuses, loan offset, and exact nominee payout split.',
        LucideIcons.shieldCheck,
        NbColors.lilac,
      ),
    ];

    return NbCard(
      color: NbColors.creamAlt,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _SectionHeading(
            badge: 'Section 2 · Lifecycle',
            badgeColor: NbColors.blush,
            title: 'How a policy lives for 10 to 30 years',
            subtitle: 'Tap any milestone to highlight its station on the 3D Life Line road above.',
          ),
          const SizedBox(height: 14),
          LayoutBuilder(
            builder: (context, c) {
              final cols = c.maxWidth >= 900 ? 3 : (c.maxWidth >= 580 ? 2 : 1);
              const gap = 12.0;
              final itemW = (c.maxWidth - (cols - 1) * gap) / cols;
              return Wrap(
                spacing: gap,
                runSpacing: gap,
                children: List.generate(details.length, (i) {
                  final d = details[i];
                  final active = _activeMilestone == i;
                  return SizedBox(
                    width: itemW,
                    child: NbCard(
                      color: d.$4,
                      onTap: () {
                        setState(() {
                          _activeMilestone = i;
                          _roadProgress = i / (details.length - 1);
                        });
                      },
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(
                                  color: NbColors.surface,
                                  borderRadius: NbRadii.controlRadius,
                                  border: Border.all(
                                    color: NbColors.ink,
                                    width: 2.2,
                                  ),
                                ),
                                child: Icon(d.$3, size: 18, color: NbColors.ink),
                              ),
                              const Spacer(),
                              if (active)
                                const NbChip(
                                  status: 'ACTIVE',
                                  labelOverride: 'Active',
                                  colorOverride: NbColors.marigold,
                                ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          Text(
                            d.$1,
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            d.$2,
                            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                  color: NbColors.ink.withValues(alpha: 0.85),
                                ),
                          ),
                        ],
                      ),
                    ),
                  );
                }),
              );
            },
          ),
          const SizedBox(height: 16),
          const NbLifecycleFlowDiagram(
            title: 'End-to-end policy lifecycle flowchart',
            subtitle:
                'Valid state transitions across collection, grace, paid-up, revival, loans, surrender, maturity, and claims.',
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // SECTION 3: Interactive Grace, Lapse, Paid-Up & Revival Slider
  // ---------------------------------------------------------------------------
  Widget _buildSection3GraceSlider(BuildContext context) {
    final graceLimit = _monthlyGraceMode ? 15 : 30;
    String statusKey;
    String statusWord;
    String explanation;
    Color panelColor;

    if (_daysOverdue == 0) {
      statusKey = 'IN_FORCE';
      statusWord = 'IN_FORCE';
      explanation = 'Paid on due date — eligible for yearly reversionary & terminal bonus (BR-10).';
      panelColor = NbColors.mint;
    } else if (_daysOverdue <= graceLimit) {
      statusKey = 'IN_GRACE';
      statusWord = 'IN_GRACE (Day $_daysOverdue of $graceLimit)';
      explanation =
          'Within the $graceLimit-day grace window (${_monthlyGraceMode ? 'Monthly' : 'Non-monthly'} mode). Full cover continues.';
      panelColor = NbColors.marigold;
    } else if (_threePlusYearsPaid) {
      statusKey = 'PAID_UP';
      statusWord = 'PAID_UP';
      explanation =
          'Unpaid past $graceLimit days with 3+ full years paid: policy converts to Paid-Up (reduced cover, no future terminal bonus).';
      panelColor = NbColors.lilac;
    } else {
      statusKey = 'LAPSED';
      statusWord = 'LAPSED';
      explanation = _daysOverdue > 180
          ? 'Unpaid past $graceLimit days under 3 paid years. Elapsed > 180 days: revival requires Underwriter approval + signed Health Declaration (BR-09).'
          : 'Unpaid past $graceLimit days under 3 paid years. Revivable within 2 years with 9% p.a. simple interest (BR-09).';
      panelColor = NbColors.coral;
    }

    return NbCard(
      color: NbColors.apricot,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _SectionHeading(
            badge: 'Section 3 · Grace & Lapse Simulator',
            badgeColor: NbColors.lemon,
            title: 'Grace, lapse, paid-up and revival in real time',
            subtitle: 'Slide overdue days past due date to inspect BR-08 and BR-09 status transitions.',
          ),
          const SizedBox(height: 14),
          NbCard(
            color: NbColors.surface,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Wrap(
                  spacing: 10,
                  runSpacing: 8,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      'Days overdue: $_daysOverdue days',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    NbChip(status: statusKey, labelOverride: statusWord),
                  ],
                ),
                Slider(
                  value: _daysOverdue.toDouble(),
                  min: 0,
                  max: 240,
                  divisions: 48,
                  activeColor: NbColors.cobalt,
                  onChanged: (v) => setState(() => _daysOverdue = v.round()),
                ),
                Wrap(
                  spacing: 10,
                  runSpacing: 8,
                  children: [
                    FilterChip(
                      label: Text(_monthlyGraceMode ? 'Monthly (15d grace)' : 'Yearly/H-Y/Q (30d grace)'),
                      selected: _monthlyGraceMode,
                      onSelected: (v) => setState(() => _monthlyGraceMode = v),
                      selectedColor: NbColors.sky,
                      backgroundColor: NbColors.subtleSurface,
                      side: const BorderSide(color: NbColors.ink, width: 2),
                    ),
                    FilterChip(
                      label: Text(_threePlusYearsPaid ? '3+ Full Years Paid' : 'Under 3 Years Paid'),
                      selected: _threePlusYearsPaid,
                      onSelected: (v) => setState(() => _threePlusYearsPaid = v),
                      selectedColor: NbColors.lilac,
                      backgroundColor: NbColors.subtleSurface,
                      side: const BorderSide(color: NbColors.ink, width: 2),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: panelColor,
                    borderRadius: NbRadii.controlRadius,
                    border: Border.all(color: NbColors.ink, width: 2.5),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        explanation,
                        style: const TextStyle(
                          fontWeight: FontWeight.w700,
                          color: NbColors.ink,
                        ),
                      ),
                      if (_daysOverdue > 180 && !_threePlusYearsPaid) ...[
                        const SizedBox(height: 8),
                        const NbChip(
                          status: 'PENDING',
                          labelOverride: 'Health Declaration Required (>180 days)',
                          colorOverride: NbColors.lemon,
                          icon: LucideIcons.fileHeart,
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // SECTION 4: Live Plans from GET /api/v1/plans/public
  // ---------------------------------------------------------------------------
  Widget _buildSection4LivePlans(
    BuildContext context,
    AsyncValue<List<InsurancePlan>> plansAsync,
  ) {
    final planTints = [NbColors.mint, NbColors.sky, NbColors.peach, NbColors.lilac];

    return NbCard(
      color: NbColors.sage,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _SectionHeading(
            badge: 'Section 4 · Live Plans',
            badgeColor: NbColors.surface,
            title: 'Active insurance plans',
            subtitle: 'Synchronized directly with active underwriting plan limits.',
          ),
          const SizedBox(height: 14),
          plansAsync.when(
            loading: () => const NbSkeleton(count: 2),
            error: (err, _) {
              final apiErr = err is ApiException ? err : null;
              return _ApiStatusBanner(
                title: 'Could not load public plans',
                message: apiErr?.message ?? 'Check backend connection and retry.',
                color: NbColors.surface,
                onRetry: () => ref.invalidate(publicPlansProvider),
              );
            },
            data: (plans) {
              if (plans.isEmpty) {
                return const NbEmpty(
                  title: 'No public plans found',
                  message: 'Run backend seed or activate plans in Admin.',
                );
              }
              return LayoutBuilder(
                builder: (context, c) {
                  final wide = c.maxWidth >= 640 && plans.length > 1;
                  final cardW = wide ? (c.maxWidth - 12) / 2 : c.maxWidth;
                  return Wrap(
                    spacing: 12,
                    runSpacing: 12,
                    children: List.generate(plans.length, (i) {
                      final plan = plans[i];
                      return SizedBox(
                        width: cardW,
                        child: NbCard(
                          color: planTints[i % planTints.length],
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      plan.name,
                                      style: Theme.of(context).textTheme.titleLarge,
                                    ),
                                  ),
                                  NbChip(
                                    status: 'ACTIVE',
                                    labelOverride: plan.planType,
                                    colorOverride: NbColors.surface,
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Text('Code: ${plan.code} · Entry Age: ${plan.minEntryAge}–${plan.maxEntryAge} yrs'),
                              Text('Term: ${plan.minTerm}–${plan.maxTerm} yrs · Max Maturity Age: ${plan.maxMaturityAge}'),
                              Text(
                                'Cover: ${NbFormatters.inrCompact(plan.minSumAssured)} – ${NbFormatters.inrCompact(plan.maxSumAssured)}',
                                style: nbTabularStyle(fontWeight: FontWeight.w700),
                              ),
                              Text(
                                plan.isTerm
                                    ? 'Pure protection term cover · Zero maturity/surrender'
                                    : 'Bonus ₹${plan.bonusRatePer1000.toStringAsFixed(0)}/₹1,000 SA · Grace ${plan.graceDays}d / ${plan.graceDaysMonthly}d',
                              ),
                              const SizedBox(height: 12),
                              NbButton(
                                label: 'Quote ${plan.name}',
                                icon: LucideIcons.arrowUp,
                                compact: true,
                                onPressed: () {
                                  setState(() {
                                    _selectedPlanId = plan.id;
                                    _termYears = _termYears.clamp(
                                      plan.minTerm,
                                      plan.maxTerm,
                                    );
                                    _quoteResult = null;
                                    _quoteError = null;
                                  });
                                  _scrollToSection(_sec1Key);
                                },
                              ),
                            ],
                          ),
                        ),
                      );
                    }),
                  );
                },
              );
            },
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // SECTION 5: Your Premium & Payout Rules Explained (BRD Formula Reference)
  // ---------------------------------------------------------------------------
  Widget _buildSection5RulesBreakdown(BuildContext context) {
    return NbCard(
      color: NbColors.lemon,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _SectionHeading(
            badge: 'Section 5 · Transparent Math',
            badgeColor: NbColors.surface,
            title: 'Your premium & benefit formulas, explained',
            subtitle: 'BRD AC-1 & AC-8 benchmark rules executed server-side in backend/src/calculations/.',
          ),
          const SizedBox(height: 14),
          const NbBreakdown(
            title: 'AC-1 Worked Premium Benchmark (BR-02 to BR-04)',
            subtitle: 'Age 30 · ₹10,00,000 Sum Assured · 20-year term · Non-tobacco',
            initiallyExpanded: true,
            steps: [
              NbBreakdownStep(
                ruleCode: 'BR-02',
                label: 'Base premium (Age 26–35 band)',
                detail: '1,000 units × ₹4.50 per ₹1,000 Sum Assured',
                value: '₹4,500.00',
              ),
              NbBreakdownStep(
                ruleCode: 'BR-02',
                label: 'Term factor (11–20 yrs = 1.00)',
                detail: 'No adjustment applied for 11–20 year terms',
                value: '₹0.00',
              ),
              NbBreakdownStep(
                ruleCode: 'BR-03',
                label: 'High Sum Assured rebate (≥ ₹10,00,000)',
                detail: '₹0.20 per ₹1,000 SA → Annual ₹4,300.00',
                value: '- ₹200.00',
              ),
              NbBreakdownStep(
                ruleCode: 'BR-03',
                label: 'Tobacco load (optional)',
                detail: '+25% loading when tobacco consumer',
                value: '₹5,375.00',
              ),
              NbBreakdownStep(
                ruleCode: 'BR-04',
                label: 'Monthly modal loading (+6% / 12)',
                detail: 'Exact server calculation (AC-1)',
                value: '₹379.83/mo',
              ),
            ],
          ),
          const SizedBox(height: 12),
          LayoutBuilder(
            builder: (context, c) {
              final wide = c.maxWidth >= 600;
              final surrenderCard = NbCard(
                color: NbColors.blush,
                child: const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    NbChip(status: 'ACTIVE', labelOverride: 'BR-12 Surrender', colorOverride: NbColors.surface),
                    SizedBox(height: 8),
                    Text(
                      'max(GSV, SSV) minus Open Loan',
                      style: TextStyle(fontWeight: FontWeight.w800),
                    ),
                    SizedBox(height: 4),
                    Text('5 yrs paid on ₹10L Endowment → GSV ₹5,160 · SSV ₹1,37,812.50.'),
                  ],
                ),
              );
              final loanCard = NbCard(
                color: NbColors.aqua,
                child: const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    NbChip(status: 'ACTIVE', labelOverride: 'BR-13 Policy Loan', colorOverride: NbColors.surface),
                    SizedBox(height: 8),
                    Text(
                      'Up to 80% of Surrender Value @ 10% p.a.',
                      style: TextStyle(fontWeight: FontWeight.w800),
                    ),
                    SizedBox(height: 4),
                    Text('Max eligible loan ₹1,10,250.00; repayments settle interest first.'),
                  ],
                ),
              );
              if (wide) {
                return Row(
                  children: [
                    Expanded(child: surrenderCard),
                    const SizedBox(width: 12),
                    Expanded(child: loanCard),
                  ],
                );
              }
              return Column(
                children: [
                  surrenderCard,
                  const SizedBox(height: 12),
                  loanCard,
                ],
              );
            },
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // SECTION 6: Built for Six Roles (Tabbed Interactive Cards)
  // ---------------------------------------------------------------------------
  Widget _buildSection6SixRoles(BuildContext context) {
    const roles = [
      (
        role: 'Customer',
        platform: 'Mobile App + Web Portal',
        color: NbColors.mint,
        icon: LucideIcons.userCheck,
        points: [
          'View active sum assured cover, next due dates, and full schedules',
          'Preview surrender value, request revival/surrender, and borrow up to 80% loan',
          'Repay loan principal & interest via UPI or Net Banking with reference tracking',
        ],
      ),
      (
        role: 'Agent',
        platform: 'Mobile App + Web Portal',
        color: NbColors.peach,
        icon: LucideIcons.briefcase,
        points: [
          'Create 4-step proposals with KYC & nominee shares scoped to own customers',
          'Track dues & lapse risk, call/SMS customers directly, and record renewal receipts',
          'Register nominee death claims (with checklist) and view own dashboard & reports',
        ],
      ),
      (
        role: 'Underwriter',
        platform: 'Web Portal Only',
        color: NbColors.sky,
        icon: LucideIcons.shieldAlert,
        points: [
          'Review pending proposals, verify KYC & nominee structure, approve or decline',
          'Idempotently issue policies and generate multi-year payment schedules',
          'Decide lapsed policy revival requests when 180+ day health declarations apply',
        ],
      ),
      (
        role: 'Cashier',
        platform: 'Web Portal Only',
        color: NbColors.lemon,
        icon: LucideIcons.banknote,
        points: [
          'Record proposal first premiums before policy issue',
          'Settle renewal dues and approved revival payments in whole instalments only',
          'Reverse erroneous receipts with immutable negative REVERSAL entries & audit logs',
        ],
      ),
      (
        role: 'Claims Officer',
        platform: 'Web Portal Only',
        color: NbColors.blush,
        icon: LucideIcons.fileCheck2,
        points: [
          'Investigate early death claims (< 3 years) with mandatory review verification',
          'Settle payouts net of loans across surviving nominees (auto-flagging all-deceased)',
          'Approve or reject policy surrender requests and policy loan disbursements',
        ],
      ),
      (
        role: 'Admin',
        platform: 'Web Portal Only',
        color: NbColors.lilac,
        icon: LucideIcons.settings2,
        points: [
          'Configure insurance plans, age-band rates, users, unlocks, and access requests',
          'Advance Business Date in Demo Time Machine & trigger daily lapse/maturity/foreclosure',
          'Audit organization-wide KPIs matched 1:1 with downloadable CSV reports',
        ],
      ),
    ];

    final active = roles[_selectedRoleIdx];

    return NbCard(
      color: NbColors.softCobalt,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _SectionHeading(
            badge: 'Section 6 · Six Roles',
            badgeColor: NbColors.surface,
            title: 'Built for all six insurance roles',
            subtitle: 'Tap any role to inspect its platform access and server-enforced responsibilities.',
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: List.generate(roles.length, (i) {
              final r = roles[i];
              final sel = i == _selectedRoleIdx;
              return ChoiceChip(
                label: Text(r.role),
                selected: sel,
                onSelected: (_) => setState(() => _selectedRoleIdx = i),
                selectedColor: r.color,
                backgroundColor: NbColors.surface,
                labelStyle: TextStyle(
                  fontWeight: sel ? FontWeight.w900 : FontWeight.w700,
                  color: NbColors.ink,
                ),
                side: BorderSide(color: NbColors.ink, width: sel ? 2.5 : 2),
              );
            }),
          ),
          const SizedBox(height: 12),
          NbCard(
            color: active.color,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: NbColors.surface,
                        borderRadius: NbRadii.controlRadius,
                        border: Border.all(color: NbColors.ink, width: 2.5),
                      ),
                      child: Icon(active.icon, color: NbColors.ink),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            active.role,
                            style: Theme.of(context).textTheme.headlineMedium,
                          ),
                          Text(
                            active.platform,
                            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                  color: NbColors.ink,
                                  fontWeight: FontWeight.w800,
                                ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                for (final pt in active.points)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Padding(
                          padding: EdgeInsets.only(top: 2),
                          child: Icon(LucideIcons.check, size: 16, color: NbColors.ink),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            pt,
                            style: const TextStyle(fontWeight: FontWeight.w600),
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // SECTION 7: Web & Mobile Mock Frames + Security Guarantees
  // ---------------------------------------------------------------------------
  Widget _buildSection7WebMobileSecurity(BuildContext context) {
    final securityChips = [
      ('5 Wrong Logins → 15m Lock', NbColors.coral),
      ('30-min Idle Timeout', NbColors.lemon),
      ('SHA-256 Token Hashing', NbColors.sky),
      ('FR-24 Role & Scope Guards', NbColors.sage),
      ('Audit Log on Every Write', NbColors.blush),
      ('NFR-3 Dashboard == Report', NbColors.aqua),
    ];

    return NbCard(
      color: NbColors.creamAlt,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _SectionHeading(
            badge: 'Section 7 · Cross-Platform & Security',
            badgeColor: NbColors.aqua,
            title: 'Identical numbers on Web & Mobile — locked down on the server',
            subtitle: 'Next.js Web Portal (all 6 roles) & Flutter Mobile App (Customer & Agent) backed by Express 5 + MySQL 8.4.',
          ),
          const SizedBox(height: 14),
          LayoutBuilder(
            builder: (context, c) {
              final sideBySide = c.maxWidth >= 620;
              final laptopMock = _DevicePreviewFrame(
                title: 'Web Portal',
                badge: 'Protected Session',
                color: NbColors.sky,
                icon: LucideIcons.laptop,
                rows: const [
                  ('Policy Lifecycle', 'IN_FORCE'),
                  ('Claims Officer Queue', 'Surrender & Loans'),
                  ('Audit Reports', 'Formula-safe export'),
                ],
              );
              final phoneMock = _DevicePreviewFrame(
                title: 'Mobile App',
                badge: 'Encrypted Auth',
                color: NbColors.peach,
                icon: LucideIcons.smartphone,
                rows: const [
                  ('Customer Cover', 'en_IN Tabular ₹'),
                  ('Agent Quick Quote', 'Instant Calculator'),
                  ('Staff Guard', 'Web Portal Only'),
                ],
              );
              if (sideBySide) {
                return Row(
                  children: [
                    Expanded(child: laptopMock),
                    const SizedBox(width: 12),
                    Expanded(child: phoneMock),
                  ],
                );
              }
              return Column(
                children: [
                  laptopMock,
                  const SizedBox(height: 12),
                  phoneMock,
                ],
              );
            },
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: securityChips
                .map(
                  (c) => NbChip(
                    status: 'ACTIVE',
                    labelOverride: c.$1,
                    colorOverride: c.$2,
                    icon: LucideIcons.lock,
                  ),
                )
                .toList(),
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // SECTION 8: FAQ Accordion, Final Call-to-Action & Footer
  // ---------------------------------------------------------------------------
  Widget _buildSection8FaqAndFooter(BuildContext context) {
    const faqs = [
      (
        'Can anyone create an account immediately from Register?',
        'No. Request Access submits a review request to Admin. No login exists until Admin approves it and provisions credentials.',
      ),
      (
        'What happens if a renewal premium is paid late during grace?',
        'Payments within grace (15 days Monthly, 30 days otherwise) settle cleanly in whole instalments oldest-first without losing continuity.',
      ),
      (
        'When is a health declaration required for policy revival?',
        'Whenever a policy has remained lapsed for more than 180 days from its earliest unpaid due date (BR-09, Gap G9).',
      ),
      (
        'Can Term plans take policy loans or be surrendered?',
        'No (Gap G6). Term plans offer pure protection cover and have zero surrender, loan, or maturity value.',
      ),
      (
        'Can a Paid-Up policy be foreclosed by loan interest?',
        'No (Gap G5). Loans apply only to IN_FORCE Endowment policies; if a policy turns PAID_UP later, open loan balance is recovered at payout.',
      ),
      (
        'What happens if staff sign in on the Flutter mobile app?',
        'Per FR-23, only Customers and Agents sign into the mobile app; staff roles see "Please use the web portal" and cannot obtain a mobile session.',
      ),
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        NbCard(
          color: NbColors.surface,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _SectionHeading(
                badge: 'Section 8 · Questions',
                badgeColor: NbColors.blush,
                title: 'Frequently asked policy questions',
                subtitle: 'Everything judges and policyholders ask about rules & security.',
              ),
              const SizedBox(height: 12),
              for (var i = 0; i < faqs.length; i++) ...[
                _FaqCard(
                  question: faqs[i].$1,
                  answer: faqs[i].$2,
                  expanded: _openFaqIdx == i,
                  onToggle: () => setState(() {
                    _openFaqIdx = _openFaqIdx == i ? null : i;
                  }),
                ),
                if (i < faqs.length - 1) const SizedBox(height: 8),
              ],
            ],
          ),
        ),
        const SizedBox(height: 16),
        NbCard(
          color: NbColors.mint,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Ready to inspect your cover or start a quote?',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 6),
              const Text(
                'Customers and Agents can sign in directly below; new users can request access for Admin approval.',
              ),
              const SizedBox(height: 14),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  NbButton(
                    label: 'Sign in',
                    icon: LucideIcons.logIn,
                    compact: true,
                    fullWidth: false,
                    onPressed: () => context.push('/login'),
                  ),
                  NbButton(
                    label: 'Request access',
                    icon: LucideIcons.userPlus,
                    compact: true,
                    fullWidth: false,
                    variant: NbButtonVariant.secondary,
                    onPressed: () => context.push('/register'),
                  ),
                  NbButton(
                    label: 'Full quote screen',
                    icon: LucideIcons.calculator,
                    compact: true,
                    fullWidth: false,
                    variant: NbButtonVariant.accent,
                    onPressed: () => context.push('/public-quote'),
                  ),
                  NbButton(
                    label: 'Back to top',
                    icon: LucideIcons.arrowUp,
                    compact: true,
                    fullWidth: false,
                    variant: NbButtonVariant.secondary,
                    onPressed: () => _scrollCtrl.animateTo(
                      0,
                      duration: const Duration(milliseconds: 350),
                      curve: Curves.easeOut,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          decoration: BoxDecoration(
            color: NbColors.creamAlt,
            borderRadius: NbRadii.controlRadius,
            border: Border.all(color: NbColors.ink, width: 2.5),
          ),
          child: Text(
            'LifeGuard Insurance Lifecycle · Cream & Light Neubrutalism Mobile Edition',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: NbColors.ink,
                  fontWeight: FontWeight.w700,
                ),
          ),
        ),
        const SizedBox(height: 12),
      ],
    );
  }
}

class _SectionHeading extends StatelessWidget {
  final String badge;
  final Color badgeColor;
  final String title;
  final String subtitle;

  const _SectionHeading({
    required this.badge,
    required this.badgeColor,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        NbChip(status: 'ACTIVE', labelOverride: badge, colorOverride: badgeColor),
        const SizedBox(height: 8),
        Text(title, style: Theme.of(context).textTheme.headlineLarge),
        const SizedBox(height: 4),
        Text(
          subtitle,
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: NbColors.mutedText,
              ),
        ),
      ],
    );
  }
}

class _ApiStatusBanner extends StatelessWidget {
  final String title;
  final String message;
  final Color color;
  final VoidCallback? onRetry;

  const _ApiStatusBanner({
    required this.title,
    required this.message,
    required this.color,
    this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: color,
        borderRadius: NbRadii.controlRadius,
        border: Border.all(color: NbColors.ink, width: 2.5),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 4),
          Text(message),
          if (onRetry != null) ...[
            const SizedBox(height: 10),
            NbButton(
              label: 'Retry',
              compact: true,
              fullWidth: false,
              variant: NbButtonVariant.secondary,
              onPressed: onRetry,
            ),
          ],
        ],
      ),
    );
  }
}

class _DevicePreviewFrame extends StatelessWidget {
  final String title;
  final String badge;
  final Color color;
  final IconData icon;
  final List<(String, String)> rows;

  const _DevicePreviewFrame({
    required this.title,
    required this.badge,
    required this.color,
    required this.icon,
    required this.rows,
  });

  @override
  Widget build(BuildContext context) {
    return NbCard(
      color: color,
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 18, color: NbColors.ink),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  title,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
              const SizedBox(width: 6),
              Flexible(
                child: NbChip(
                  status: 'ACTIVE',
                  labelOverride: badge,
                  colorOverride: NbColors.surface,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: NbColors.surface,
              borderRadius: NbRadii.controlRadius,
              border: Border.all(color: NbColors.ink, width: 2),
            ),
            child: Column(
              children: rows
                  .map(
                    (r) => Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(
                              r.$1,
                              style: const TextStyle(fontWeight: FontWeight.w600),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Flexible(
                            child: Text(
                              r.$2,
                              textAlign: TextAlign.right,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                color: NbColors.cobalt,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  )
                  .toList(),
            ),
          ),
        ],
      ),
    );
  }
}

class _FaqCard extends StatelessWidget {
  final String question;
  final String answer;
  final bool expanded;
  final VoidCallback onToggle;

  const _FaqCard({
    required this.question,
    required this.answer,
    required this.expanded,
    required this.onToggle,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onToggle,
      borderRadius: NbRadii.controlRadius,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: expanded ? NbColors.lemon : NbColors.subtleSurface,
          borderRadius: NbRadii.controlRadius,
          border: Border.all(color: NbColors.ink, width: 2.5),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    question,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                ),
                const SizedBox(width: 8),
                Icon(
                  expanded ? LucideIcons.chevronUp : LucideIcons.chevronDown,
                  size: 18,
                  color: NbColors.ink,
                ),
              ],
            ),
            if (expanded) ...[
              const SizedBox(height: 8),
              Text(answer),
            ],
          ],
        ),
      ),
    );
  }
}
