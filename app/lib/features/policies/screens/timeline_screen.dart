import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../data/policy_repository.dart';

class TimelineScreen extends ConsumerStatefulWidget {
  final int policyId;

  const TimelineScreen({super.key, required this.policyId});

  @override
  ConsumerState<TimelineScreen> createState() => _TimelineScreenState();
}

class _TimelineScreenState extends ConsumerState<TimelineScreen> {
  List<NbTimelineItem> _items = const [];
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
      final list = await ref
          .read(policyRepositoryProvider)
          .getTimeline(widget.policyId);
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
    return Scaffold(
      appBar: AppBar(title: const Text('Status timeline (FR-16)')),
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
                      : _items.isEmpty
                          ? const NbEmpty(
                              title: 'No status history',
                              message:
                                  'Status transitions for this policy will appear here.',
                            )
                          : Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                NbStepFlowDiagram(
                                  title: 'Transition path',
                                  cardColor: NbColors.creamAlt,
                                  steps: _items
                                      .asMap()
                                      .entries
                                      .map(
                                        (e) => NbFlowStep(
                                          title: NbFormatters.humanizeEnum(
                                            e.value.toStatus,
                                          ),
                                          subtitle: NbFormatters.dateLabel(
                                            e.value.businessDate,
                                          ),
                                          active: e.key == _items.length - 1,
                                          completed: e.key < _items.length - 1,
                                        ),
                                      )
                                      .toList(),
                                ),
                                const SizedBox(height: 14),
                                NbTimeline(items: _items),
                              ],
                            )),
            ),
          ),
        ),
      ),
    );
  }
}
