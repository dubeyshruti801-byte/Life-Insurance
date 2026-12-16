import 'dart:math' as math;
import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import '../../core/theme/nb_theme.dart';
import '../../core/theme/nb_tokens.dart';
import '../../core/utils/formatters.dart';
import 'nb_card.dart';
import 'nb_chip.dart';

/// Single metric slice or bar entry rendered by Neubrutalist chart cards.
class NbChartDatum {
  final String label;
  final double value;
  final Color color;
  final String? displayValue;

  const NbChartDatum({
    required this.label,
    required this.value,
    required this.color,
    this.displayValue,
  });
}

/// Interactive Neubrutalist donut (`PieChart`) card displaying real proportional
/// breakdowns (policy mix, loan utilization, report share) with legend pills.
class NbDonutBreakdownCard extends StatefulWidget {
  final String title;
  final String? subtitle;
  final String centerLabel;
  final String centerValue;
  final List<NbChartDatum> items;
  final Color cardColor;
  final String emptyMessage;
  final bool formatAsCurrency;

  const NbDonutBreakdownCard({
    super.key,
    required this.title,
    this.subtitle,
    required this.centerLabel,
    required this.centerValue,
    required this.items,
    this.cardColor = NbColors.surface,
    this.emptyMessage = 'No active values yet.',
    this.formatAsCurrency = true,
  });

  @override
  State<NbDonutBreakdownCard> createState() => _NbDonutBreakdownCardState();
}

class _NbDonutBreakdownCardState extends State<NbDonutBreakdownCard> {
  int? _touchedIndex;

  String _formatItem(NbChartDatum item) {
    if (item.displayValue != null) return item.displayValue!;
    if (widget.formatAsCurrency) return NbFormatters.inr(item.value);
    if (item.value == item.value.roundToDouble()) {
      return '${item.value.round()}';
    }
    return item.value.toStringAsFixed(2);
  }

  @override
  Widget build(BuildContext context) {
    final positive = widget.items.where((e) => e.value > 0).toList();
    final total = positive.fold<double>(0, (sum, e) => sum + e.value);

    return NbCard(
      color: widget.cardColor,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      widget.title,
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    if (widget.subtitle != null &&
                        widget.subtitle!.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        widget.subtitle!,
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ],
                ),
              ),
              if (_touchedIndex != null &&
                  _touchedIndex! >= 0 &&
                  _touchedIndex! < positive.length)
                NbChip(
                  status: 'ACTIVE',
                  labelOverride:
                      '${positive[_touchedIndex!].label}: ${_formatItem(positive[_touchedIndex!])}',
                  colorOverride: positive[_touchedIndex!].color,
                ),
            ],
          ),
          const SizedBox(height: 12),
          if (total <= 0)
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: NbColors.paper,
                borderRadius: NbRadii.controlRadius,
                border: Border.all(color: NbColors.ink, width: 2),
              ),
              child: Text(
                widget.emptyMessage,
                style: Theme.of(context).textTheme.bodyMedium,
              ),
            )
          else
            LayoutBuilder(
              builder: (context, constraints) {
                final sideBySide = constraints.maxWidth >= 480;
                final donut = SizedBox(
                  width: 170,
                  height: 170,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      PieChart(
                        PieChartData(
                          sectionsSpace: 3,
                          centerSpaceRadius: 44,
                          pieTouchData: PieTouchData(
                            touchCallback: (event, response) {
                              if (!event.isInterestedForInteractions ||
                                  response == null ||
                                  response.touchedSection == null) {
                                if (_touchedIndex != null) {
                                  setState(() => _touchedIndex = null);
                                }
                                return;
                              }
                              final idx =
                                  response.touchedSection!.touchedSectionIndex;
                              setState(() {
                                _touchedIndex = idx >= 0 ? idx : null;
                              });
                            },
                          ),
                          sections: List.generate(positive.length, (i) {
                            final item = positive[i];
                            final touched = i == _touchedIndex;
                            final pct = (item.value / total) * 100;
                            return PieChartSectionData(
                              color: item.color,
                              value: item.value,
                              radius: touched ? 34 : 28,
                              borderSide: const BorderSide(
                                color: NbColors.ink,
                                width: 2.2,
                              ),
                              title: pct >= 12 ? '${pct.round()}%' : '',
                              titleStyle: const TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                                color: NbColors.ink,
                              ),
                            );
                          }),
                        ),
                      ),
                      Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            widget.centerLabel,
                            style:
                                Theme.of(context).textTheme.bodySmall?.copyWith(
                                      fontSize: 10.5,
                                      fontWeight: FontWeight.w700,
                                    ),
                          ),
                          const SizedBox(height: 2),
                          ConstrainedBox(
                            constraints: const BoxConstraints(maxWidth: 82),
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text(
                                widget.centerValue,
                                style: nbHeroNumberStyle(fontSize: 15),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                );

                final legend = Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: List.generate(widget.items.length, (i) {
                    final item = widget.items[i];
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 8,
                        ),
                        decoration: BoxDecoration(
                          color: NbColors.subtleSurface,
                          borderRadius: NbRadii.controlRadius,
                          border: Border.all(color: NbColors.ink, width: 2),
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 12,
                              height: 12,
                              decoration: BoxDecoration(
                                color: item.color,
                                shape: BoxShape.circle,
                                border:
                                    Border.all(color: NbColors.ink, width: 1.8),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                item.label,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              _formatItem(item),
                              style: nbTabularStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }),
                );

                if (sideBySide) {
                  return Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      donut,
                      const SizedBox(width: 16),
                      Expanded(child: legend),
                    ],
                  );
                }

                return Column(
                  children: [
                    Center(child: donut),
                    const SizedBox(height: 12),
                    legend,
                  ],
                );
              },
            ),
        ],
      ),
    );
  }
}

/// Interactive Neubrutalist `BarChart` card comparing real numerical metrics
/// cleanly across 360px phones (horizontally scrollable when crowded) and desktops.
class NbBarComparisonCard extends StatefulWidget {
  final String title;
  final String? subtitle;
  final List<NbChartDatum> bars;
  final Color cardColor;
  final bool formatAsCurrency;
  final double height;

  const NbBarComparisonCard({
    super.key,
    required this.title,
    this.subtitle,
    required this.bars,
    this.cardColor = NbColors.surface,
    this.formatAsCurrency = true,
    this.height = 195,
  });

  @override
  State<NbBarComparisonCard> createState() => _NbBarComparisonCardState();
}

class _NbBarComparisonCardState extends State<NbBarComparisonCard> {
  int? _touchedGroup;

  String _formatVal(NbChartDatum b) {
    if (b.displayValue != null) return b.displayValue!;
    if (widget.formatAsCurrency) return NbFormatters.inr(b.value);
    if (b.value == b.value.roundToDouble()) return '${b.value.round()}';
    return b.value.toStringAsFixed(2);
  }

  @override
  Widget build(BuildContext context) {
    final maxVal = widget.bars.fold<double>(
      0,
      (m, e) => math.max(m, math.max(0, e.value)),
    );
    final ceiling = maxVal <= 0 ? 10.0 : (maxVal * 1.18);

    return NbCard(
      color: widget.cardColor,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      widget.title,
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    if (widget.subtitle != null &&
                        widget.subtitle!.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        widget.subtitle!,
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ],
                ),
              ),
              if (_touchedGroup != null &&
                  _touchedGroup! >= 0 &&
                  _touchedGroup! < widget.bars.length)
                NbChip(
                  status: 'ACTIVE',
                  labelOverride: _formatVal(widget.bars[_touchedGroup!]),
                  colorOverride: widget.bars[_touchedGroup!].color,
                ),
            ],
          ),
          const SizedBox(height: 12),
          if (widget.bars.isEmpty)
            const Text('No comparison data available yet.')
          else
            LayoutBuilder(
              builder: (context, constraints) {
                final minChartWidth = widget.bars.length * 64.0;
                final chartWidth = math.max(constraints.maxWidth, minChartWidth);
                final barWidth = widget.bars.length > 6 ? 18.0 : 24.0;

                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: SizedBox(
                        width: chartWidth,
                        height: widget.height,
                        child: BarChart(
                          BarChartData(
                            maxY: ceiling,
                            borderData: FlBorderData(show: false),
                            gridData: const FlGridData(
                              show: true,
                              drawVerticalLine: false,
                            ),
                            barTouchData: BarTouchData(
                              touchCallback: (event, response) {
                                if (!event.isInterestedForInteractions ||
                                    response == null ||
                                    response.spot == null) {
                                  if (_touchedGroup != null) {
                                    setState(() => _touchedGroup = null);
                                  }
                                  return;
                                }
                                setState(() {
                                  _touchedGroup =
                                      response.spot!.touchedBarGroupIndex;
                                });
                              },
                            ),
                            titlesData: FlTitlesData(
                              topTitles: const AxisTitles(
                                sideTitles: SideTitles(showTitles: false),
                              ),
                              rightTitles: const AxisTitles(
                                sideTitles: SideTitles(showTitles: false),
                              ),
                              leftTitles: const AxisTitles(
                                sideTitles: SideTitles(showTitles: false),
                              ),
                              bottomTitles: AxisTitles(
                                sideTitles: SideTitles(
                                  showTitles: true,
                                  reservedSize: 30,
                                  getTitlesWidget: (val, _) {
                                    final idx = val.toInt();
                                    if (idx < 0 || idx >= widget.bars.length) {
                                      return const SizedBox.shrink();
                                    }
                                    return Padding(
                                      padding: const EdgeInsets.only(top: 6),
                                      child: Text(
                                        widget.bars[idx].label,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.w800,
                                          color: NbColors.ink,
                                        ),
                                      ),
                                    );
                                  },
                                ),
                              ),
                            ),
                            barGroups: List.generate(widget.bars.length, (i) {
                              final bar = widget.bars[i];
                              final touched = i == _touchedGroup;
                              return BarChartGroupData(
                                x: i,
                                barRods: [
                                  BarChartRodData(
                                    toY: math.max(0, bar.value),
                                    width: touched ? barWidth + 4 : barWidth,
                                    color: bar.color,
                                    borderSide: const BorderSide(
                                      color: NbColors.ink,
                                      width: 2.2,
                                    ),
                                    borderRadius: const BorderRadius.only(
                                      topLeft: Radius.circular(8),
                                      topRight: Radius.circular(8),
                                    ),
                                  ),
                                ],
                              );
                            }),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: widget.bars
                          .map(
                            (b) => Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 6,
                              ),
                              decoration: BoxDecoration(
                                color: NbColors.subtleSurface,
                                borderRadius: NbRadii.pillRadius,
                                border:
                                    Border.all(color: NbColors.ink, width: 2),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Container(
                                    width: 10,
                                    height: 10,
                                    decoration: BoxDecoration(
                                      color: b.color,
                                      shape: BoxShape.circle,
                                      border: Border.all(
                                        color: NbColors.ink,
                                        width: 1.5,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 6),
                                  Flexible(
                                    child: Text(
                                      '${b.label}: ${_formatVal(b)}',
                                      softWrap: true,
                                      style: nbTabularStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          )
                          .toList(),
                    ),
                  ],
                );
              },
            ),
        ],
      ),
    );
  }
}
