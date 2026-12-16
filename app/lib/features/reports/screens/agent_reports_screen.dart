import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/launcher_helper.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../../quote/data/quote_repository.dart';
import '../data/report_repository.dart';

/// Agent Reports (FR-26 "Agent list only"): own `premiumDue` & `lapsedRevived`.
class AgentReportsScreen extends ConsumerStatefulWidget {
  const AgentReportsScreen({super.key});

  @override
  ConsumerState<AgentReportsScreen> createState() => _AgentReportsScreenState();
}

class _AgentReportsScreenState extends ConsumerState<AgentReportsScreen> {
  String _type = 'premiumDue';
  String _from = '';
  String _to = '';
  int? _planId;

  NbReportData? _report;
  bool _loading = true;
  bool _exporting = false;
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
      final res = await ref.read(reportRepositoryProvider).getAgentReport(
            type: _type,
            from: _from.isEmpty ? null : _from,
            to: _to.isEmpty ? null : _to,
            planId: _planId,
          );
      if (!mounted) return;
      setState(() => _report = res);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = ApiException.fromError(
          e,
          fallback: 'Could not load report data. Please try again.',
        );
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _exportCsv() async {
    setState(() => _exporting = true);
    try {
      final csv = await ref.read(reportRepositoryProvider).exportAgentReportCsv(
            type: _type,
            from: _from.isEmpty ? null : _from,
            to: _to.isEmpty ? null : _to,
            planId: _planId,
          );
      if (!mounted) return;
      await LauncherHelper.shareCsvExport(
        context,
        filename: '${_type}_report.csv',
        csvContent: csv,
      );
    } catch (e) {
      if (!mounted) return;
      final msg = ApiException.userMessage(
        e,
        fallback: 'Could not export CSV report. Please try again.',
      );
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(msg)),
      );
    } finally {
      if (mounted) setState(() => _exporting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final plans = ref.watch(plansProvider).value ?? const [];

    return Scaffold(
      appBar: AppBar(title: const Text('Agent reports (FR-26)')),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _load,
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            child: NbResponsiveContainer(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: NbButton(
                          label: 'Premium due',
                          compact: true,
                          variant: _type == 'premiumDue'
                              ? NbButtonVariant.accent
                              : NbButtonVariant.secondary,
                          onPressed: () {
                            if (_type != 'premiumDue') {
                              setState(() => _type = 'premiumDue');
                              _load();
                            }
                          },
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: NbButton(
                          label: 'Lapsed & revived',
                          compact: true,
                          variant: _type == 'lapsedRevived'
                              ? NbButtonVariant.accent
                              : NbButtonVariant.secondary,
                          onPressed: () {
                            if (_type != 'lapsedRevived') {
                              setState(() => _type = 'lapsedRevived');
                              _load();
                            }
                          },
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  NbCard(
                    color: NbColors.surface,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: NbDateField(
                                label: 'From',
                                valueIso: _from,
                                onSelected: (v) => setState(() => _from = v),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: NbDateField(
                                label: 'To',
                                valueIso: _to,
                                onSelected: (v) => setState(() => _to = v),
                              ),
                            ),
                          ],
                        ),
                        if (plans.isNotEmpty) ...[
                          const SizedBox(height: 10),
                          NbSelect<int?>(
                            label: 'Plan',
                            value: _planId,
                            options: [
                              const NbSelectOption<int?>(
                                value: null,
                                label: 'All plans',
                              ),
                              ...plans.map(
                                (p) => NbSelectOption<int?>(
                                  value: p.id,
                                  label: p.name,
                                ),
                              ),
                            ],
                            onChanged: (v) => setState(() => _planId = v),
                          ),
                        ],
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: NbButton(
                                label: 'Apply filters',
                                compact: true,
                                onPressed: _load,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: NbButton(
                                label: 'Export CSV',
                                icon: LucideIcons.download,
                                compact: true,
                                variant: NbButtonVariant.mint,
                                loading: _exporting,
                                onPressed: _exportCsv,
                              ),
                            ),
                          ],
                        ),
                      ],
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
                  else if (_report != null) ...[
                    _buildReportVisualSummary(_report!),
                    NbReportList(report: _report!),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildReportVisualSummary(NbReportData report) {
    if (report.rows.isEmpty) return const SizedBox.shrink();

    if (_type == 'premiumDue') {
      final bars = report.rows.take(8).toList().asMap().entries.map((entry) {
        final r = entry.value;
        final label = (r['policyNumber'] ?? '#${entry.key + 1}').toString();
        final amt = double.tryParse((r['amount'] ?? 0).toString()) ?? 0;
        return NbChartDatum(
          label: label,
          value: amt,
          color: NbColors.marigold,
        );
      }).toList();
      if (bars.isEmpty) return const SizedBox.shrink();
      return Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: NbBarComparisonCard(
          title: 'Due amounts by policy',
          subtitle: 'Visual summary of top ${bars.length} overdue items',
          bars: bars,
        ),
      );
    }

    int lapsed = 0;
    int revived = 0;
    int paidUp = 0;
    for (final r in report.rows) {
      final status = (r['toStatus'] ?? r['status'] ?? '').toString().toUpperCase();
      if (status == 'LAPSED') {
        lapsed++;
      } else if (status == 'IN_FORCE' || status == 'REVIVED') {
        revived++;
      } else if (status == 'PAID_UP') {
        paidUp++;
      }
    }
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: NbDonutBreakdownCard(
        title: 'Lapsed vs revived status mix',
        subtitle: 'Live status transitions across your assigned policies',
        centerLabel: 'Events',
        centerValue: '${report.rows.length}',
        formatAsCurrency: false,
        emptyMessage: 'No lapsed or revived transitions in this period.',
        items: [
          NbChartDatum(
            label: 'Lapsed',
            value: lapsed.toDouble(),
            color: NbColors.coral,
          ),
          NbChartDatum(
            label: 'Revived / In force',
            value: revived.toDouble(),
            color: NbColors.mint,
          ),
          if (paidUp > 0)
            NbChartDatum(
              label: 'Paid-up',
              value: paidUp.toDouble(),
              color: NbColors.lilac,
            ),
        ],
      ),
    );
  }
}
