import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../data/policy_models.dart';
import '../data/policy_repository.dart';

class PolicyScheduleScreen extends ConsumerStatefulWidget {
  final int policyId;

  const PolicyScheduleScreen({super.key, required this.policyId});

  @override
  ConsumerState<PolicyScheduleScreen> createState() =>
      _PolicyScheduleScreenState();
}

class _PolicyScheduleScreenState extends ConsumerState<PolicyScheduleScreen> {
  List<ScheduleInstallment> _items = const [];
  bool _loading = true;
  ApiException? _error;
  String _filter = '';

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
      final list = await ref
          .read(policyRepositoryProvider)
          .getSchedule(widget.policyId);
      if (!mounted) return;
      setState(() => _items = list);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _filter.isEmpty
        ? _items
        : _items
            .where((i) => i.status.toUpperCase() == _filter)
            .toList();

    return Scaffold(
      appBar: AppBar(title: const Text('Instalment schedule')),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _load,
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            child: NbResponsiveContainer(
              child: _loading
                  ? const NbSkeleton(count: 4)
                  : (_error != null
                      ? NbErrorState(
                          message: _error!.message,
                          isOffline: _error!.isOffline,
                          onRetry: _load,
                        )
                      : Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: [
                                for (final f in const [
                                  ('', 'All'),
                                  ('PAID', 'Paid'),
                                  ('UNPAID', 'Unpaid'),
                                ])
                                  ChoiceChip(
                                    label: Text(f.$2),
                                    selected: _filter == f.$1,
                                    onSelected: (_) =>
                                        setState(() => _filter = f.$1),
                                  ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            if (filtered.isEmpty)
                              const NbEmpty(
                                title: 'No instalments',
                                message: 'No schedule entries match your filter.',
                              )
                            else
                              ...filtered.map(
                                (inst) => Padding(
                                  padding: const EdgeInsets.only(bottom: 10),
                                  child: NbCard(
                                    padding: const EdgeInsets.all(14),
                                    child: Row(
                                      children: [
                                        Expanded(
                                          child: Column(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.start,
                                            children: [
                                              Text(
                                                'Instalment #${inst.installmentNumber}',
                                                style: Theme.of(context)
                                                    .textTheme
                                                    .titleMedium,
                                              ),
                                              Text(
                                                'Due: ${NbFormatters.dateLabel(inst.dueDate)}'
                                                '${inst.paidDate != null ? ' · Paid: ${NbFormatters.dateLabel(inst.paidDate)}' : ''}',
                                                style: Theme.of(context)
                                                    .textTheme
                                                    .bodySmall,
                                              ),
                                            ],
                                          ),
                                        ),
                                        Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.end,
                                          children: [
                                            Text(
                                              NbFormatters.inr(inst.amount),
                                              style: nbTabularStyle(
                                                fontSize: 15,
                                                fontWeight: FontWeight.w800,
                                              ),
                                            ),
                                            const SizedBox(height: 4),
                                            NbChip(status: inst.status),
                                          ],
                                        ),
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
