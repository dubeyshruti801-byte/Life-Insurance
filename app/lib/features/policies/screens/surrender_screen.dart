import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../data/policy_models.dart';
import '../data/policy_repository.dart';

class SurrenderScreen extends ConsumerStatefulWidget {
  final int policyId;

  const SurrenderScreen({super.key, required this.policyId});

  @override
  ConsumerState<SurrenderScreen> createState() => _SurrenderScreenState();
}

class _SurrenderScreenState extends ConsumerState<SurrenderScreen> {
  SurrenderValueResult? _value;
  List<SurrenderRequestItem> _requests = const [];
  bool _loading = true;
  bool _submitting = false;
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
      SurrenderValueResult? val;
      try {
        val = await repo.getSurrenderValue(widget.policyId);
      } on ApiException catch (e) {
        if (!e.isBusinessRule && !e.isNotFound && !e.isNotImplemented) rethrow;
        val = SurrenderValueResult(
          eligible: false,
          reason: e.message,
          yearsPaid: 0,
          gsv: 0,
          ssv: 0,
          factor: 0,
          surrenderValue: 0,
          loanOutstanding: 0,
          netPayable: 0,
          paidUpSumAssured: 0,
          bonus: 0,
        );
      }
      List<SurrenderRequestItem> list = const [];
      try {
        list = await repo.listSurrenders(widget.policyId);
      } on ApiException catch (e) {
        if (!e.isNotImplemented) rethrow;
      }
      if (!mounted) return;
      setState(() {
        _value = val;
        _requests = list;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = ApiException.fromError(
          e,
          fallback: 'Could not load surrender details. Please try again.',
        );
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _requestSurrender() async {
    setState(() => _submitting = true);
    try {
      await ref.read(policyRepositoryProvider).requestSurrender(widget.policyId);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Surrender request submitted')),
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
        const SnackBar(content: Text('Could not submit surrender request. Please retry.')),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final hasOpenRequest = _requests.any(
      (r) =>
          r.status.toUpperCase() == 'PENDING' ||
          r.status.toUpperCase() == 'REQUESTED',
    );

    return Scaffold(
      appBar: AppBar(title: const Text('Surrender value (FR-18)')),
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
                            if (_value != null && _value!.eligible) ...[
                              NbAnimateEntry(
                                index: 0,
                                child: NbCard(
                                  color: NbColors.marigold,
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        'Net surrender payable',
                                        style: Theme.of(context)
                                            .textTheme
                                            .titleMedium,
                                      ),
                                      const SizedBox(height: 6),
                                      Text(
                                        NbFormatters.inr(_value!.netPayable),
                                        style: nbHeroNumberStyle(fontSize: 30),
                                      ),
                                      const SizedBox(height: 4),
                                      Text(
                                        'Gross value: ${NbFormatters.inr(_value!.surrenderValue)} · Loan deduction: ${NbFormatters.inr(_value!.loanOutstanding)}',
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                              const SizedBox(height: 12),
                              NbBarComparisonCard(
                                title: 'Surrender value & payout breakdown',
                                subtitle: 'GSV vs SSV comparison net of open policy loan',
                                bars: [
                                  NbChartDatum(
                                    label: 'GSV',
                                    value: _value!.gsv,
                                    color: NbColors.sky,
                                  ),
                                  NbChartDatum(
                                    label: 'SSV',
                                    value: _value!.ssv,
                                    color: NbColors.lilac,
                                  ),
                                  NbChartDatum(
                                    label: 'Gross SV',
                                    value: _value!.surrenderValue,
                                    color: NbColors.marigold,
                                  ),
                                  NbChartDatum(
                                    label: 'Loan',
                                    value: _value!.loanOutstanding,
                                    color: NbColors.coral,
                                  ),
                                  NbChartDatum(
                                    label: 'Net Pay',
                                    value: _value!.netPayable,
                                    color: NbColors.mint,
                                  ),
                                ],
                              ),
                              const SizedBox(height: 12),
                              NbAnimateEntry(
                                index: 1,
                                child: NbBreakdown(
                                  title: 'Show your working',
                                  subtitle: 'BR-12 GSV vs SSV calculation',
                                  steps: _value!.breakdownSteps,
                                  initiallyExpanded: true,
                                ),
                              ),
                              if (!hasOpenRequest) ...[
                                const SizedBox(height: 14),
                                NbAnimateEntry(
                                  index: 2,
                                  child: NbButton(
                                    label: 'Request surrender',
                                    icon: LucideIcons.banknoteArrowDown,
                                    variant: NbButtonVariant.danger,
                                    loading: _submitting,
                                    onPressed: _requestSurrender,
                                  ),
                                ),
                              ],
                            ] else if (_value != null)
                              NbEmpty(
                                title: 'Surrender not eligible',
                                message: _value!.reason ??
                                    'Surrender requires an endowment policy with at least 3 full years paid.',
                                icon: LucideIcons.info,
                              ),
                            const SizedBox(height: 14),
                            Text(
                              'Surrender requests',
                              style: Theme.of(context).textTheme.titleLarge,
                            ),
                            const SizedBox(height: 8),
                            if (_requests.isEmpty)
                              const NbEmpty(
                                title: 'No surrender requests',
                                message: 'No surrender requests raised for this policy.',
                              )
                            else
                              ..._requests.map(
                                (r) => Padding(
                                  padding: const EdgeInsets.only(bottom: 10),
                                  child: NbCard(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            Expanded(
                                              child: Text(
                                                NbFormatters.inr(r.netPayable),
                                                style: nbHeroNumberStyle(
                                                  fontSize: 20,
                                                ),
                                              ),
                                            ),
                                            NbChip(status: r.status),
                                          ],
                                        ),
                                        if (r.decisionReason != null &&
                                            r.decisionReason!.isNotEmpty)
                                          Text('Note: ${r.decisionReason}'),
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        )),
            ),
          ),
        ),
      ),
    );
  }
}
