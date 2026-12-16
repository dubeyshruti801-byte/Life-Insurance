import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../data/policy_models.dart';
import '../data/policy_repository.dart';

class MaturityScreen extends ConsumerStatefulWidget {
  final int policyId;

  const MaturityScreen({super.key, required this.policyId});

  @override
  ConsumerState<MaturityScreen> createState() => _MaturityScreenState();
}

class _MaturityScreenState extends ConsumerState<MaturityScreen> {
  String _asOnDate = NbFormatters.isoDate(DateTime.now());
  MaturityValueResult? _result;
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
          .read(policyRepositoryProvider)
          .getMaturityValue(widget.policyId, asOnDate: _asOnDate);
      if (!mounted) return;
      setState(() => _result = res);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = ApiException.fromError(
          e,
          fallback: 'Could not load maturity calculation. Please try again.',
        );
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Maturity & bonus (FR-17)')),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _load,
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            child: NbResponsiveContainer(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  NbCard(
                    child: NbDateField(
                      label: 'As-on date',
                      valueIso: _asOnDate,
                      firstDate: DateTime(2000, 1, 1),
                      lastDate: DateTime(2080, 12, 31),
                      onSelected: (iso) {
                        setState(() => _asOnDate = iso);
                        _load();
                      },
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
                  else if (_result == null)
                    const NbEmpty(
                      title: 'No maturity data',
                      message: 'No maturity details returned for this policy.',
                    )
                  else ...[
                    NbCard(
                      color: NbColors.mint,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Maturity value as on ${NbFormatters.dateLabel(_result!.asOnDate)}',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: 6),
                          Text(
                            NbFormatters.inr(_result!.total),
                            style: nbHeroNumberStyle(fontSize: 30),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Sum Assured ${NbFormatters.inrCompact(_result!.sumAssured)} + Bonus ${NbFormatters.inr(_result!.totalBonus)} + Terminal ${NbFormatters.inr(_result!.terminalBonus)}',
                            style: nbTabularStyle(fontSize: 13.5),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                    NbBreakdown(
                      title: 'Show your working',
                      subtitle: 'BR-10 endowment maturity breakdown',
                      steps: [
                        NbBreakdownStep(
                          ruleCode: 'BR-10',
                          label: 'Base sum assured',
                          value: NbFormatters.inr(_result!.sumAssured),
                        ),
                        NbBreakdownStep(
                          ruleCode: 'BR-10',
                          label: 'Earned yearly bonuses (${_result!.years.length} yrs)',
                          value: NbFormatters.inr(_result!.totalBonus),
                        ),
                        NbBreakdownStep(
                          ruleCode: 'BR-10',
                          label: '5% terminal bonus (if never lapsed)',
                          value: NbFormatters.inr(_result!.terminalBonus),
                        ),
                        NbBreakdownStep(
                          ruleCode: 'BR-10',
                          label: 'Total maturity value',
                          value: NbFormatters.inr(_result!.total),
                        ),
                      ],
                    ),
                    if (_result!.years.isNotEmpty) ...[
                      const SizedBox(height: 14),
                      NbAnimateEntry(
                        index: 1,
                        child: NbCard(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Yearly bonus chart',
                                style: Theme.of(context).textTheme.titleLarge,
                              ),
                              const SizedBox(height: 12),
                              SizedBox(
                                height: 196,
                                child: LayoutBuilder(
                                  builder: (context, chartConstraints) {
                                    final years = _result!.years;
                                    final minWidth = years.length > 10
                                        ? years.length * 32.0
                                        : chartConstraints.maxWidth;
                                    final chartWidth =
                                        minWidth > chartConstraints.maxWidth
                                            ? minWidth
                                            : chartConstraints.maxWidth;
                                    final barW = years.length > 15 ? 14.0 : 18.0;
                                    return SingleChildScrollView(
                                      scrollDirection: Axis.horizontal,
                                      child: SizedBox(
                                        width: chartWidth,
                                        height: 196,
                                        child: BarChart(
                                          BarChartData(
                                            borderData: FlBorderData(show: false),
                                            gridData: const FlGridData(show: true),
                                            titlesData: FlTitlesData(
                                              topTitles: const AxisTitles(
                                                sideTitles: SideTitles(
                                                  showTitles: false,
                                                ),
                                              ),
                                              rightTitles: const AxisTitles(
                                                sideTitles: SideTitles(
                                                  showTitles: false,
                                                ),
                                              ),
                                              leftTitles: const AxisTitles(
                                                sideTitles: SideTitles(
                                                  showTitles: false,
                                                ),
                                              ),
                                              bottomTitles: AxisTitles(
                                                sideTitles: SideTitles(
                                                  showTitles: true,
                                                  reservedSize: 24,
                                                  getTitlesWidget: (val, _) =>
                                                      Text(
                                                    'Y${val.toInt()}',
                                                    style: const TextStyle(
                                                      fontSize: 10,
                                                      fontWeight:
                                                          FontWeight.w700,
                                                    ),
                                                  ),
                                                ),
                                              ),
                                            ),
                                            barGroups: years
                                                .map(
                                                  (y) => BarChartGroupData(
                                                    x: y.year,
                                                    barRods: [
                                                      BarChartRodData(
                                                        toY: y.bonus,
                                                        width: barW,
                                                        color: y.paidOnTime
                                                            ? NbColors.cobalt
                                                            : NbColors.coral,
                                                        borderSide:
                                                            const BorderSide(
                                                          color: NbColors.ink,
                                                          width: 1.5,
                                                        ),
                                                        borderRadius:
                                                            BorderRadius
                                                                .circular(4),
                                                      ),
                                                    ],
                                                  ),
                                                )
                                                .toList(),
                                          ),
                                        ),
                                      ),
                                    );
                                  },
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      ...List.generate(_result!.years.length, (idx) {
                        final y = _result!.years[idx];
                        return NbAnimateEntry(
                          index: idx,
                          child: Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: NbCard(
                              padding: const EdgeInsets.all(12),
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Expanded(
                                    child: Wrap(
                                      spacing: 8,
                                      runSpacing: 4,
                                      crossAxisAlignment:
                                          WrapCrossAlignment.center,
                                      children: [
                                        Text(
                                          'Year ${y.year}',
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                        NbChip(
                                          status: y.paidOnTime
                                              ? 'ON_TIME'
                                              : 'LATE',
                                          labelOverride: y.paidOnTime
                                              ? 'On time'
                                              : 'Missed grace',
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Text(
                                    NbFormatters.inr(y.bonus),
                                    style: nbTabularStyle(
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        );
                      }),
                    ],
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
