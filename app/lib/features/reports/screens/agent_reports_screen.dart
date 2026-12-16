import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_tokens.dart';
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
    } finally {
      if (mounted) setState(() => _loading = false);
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
                        NbButton(
                          label: 'Apply filters',
                          compact: true,
                          onPressed: _load,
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
                  else if (_report != null)
                    NbReportList(report: _report!),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
