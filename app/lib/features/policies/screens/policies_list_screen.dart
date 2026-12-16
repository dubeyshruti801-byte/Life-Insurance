import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../../quote/data/quote_repository.dart';
import '../data/policy_models.dart';
import '../data/policy_repository.dart';

class PoliciesListScreen extends ConsumerStatefulWidget {
  final bool embedded;

  const PoliciesListScreen({super.key, this.embedded = false});

  @override
  ConsumerState<PoliciesListScreen> createState() => _PoliciesListScreenState();
}

class _PoliciesListScreenState extends ConsumerState<PoliciesListScreen> {
  final _searchCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();

  String _status = '';
  int? _planId;
  bool _loading = true;
  bool _loadingMore = false;
  ApiException? _error;
  int _page = 1;
  bool _hasMore = false;
  List<PolicySummary> _items = const [];

  @override
  void initState() {
    super.initState();
    _scrollCtrl.addListener(_onScroll);
    _load(reset: true);
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollCtrl.position.pixels >=
            _scrollCtrl.position.maxScrollExtent - 200 &&
        !_loadingMore &&
        !_loading &&
        _hasMore) {
      _load(reset: false);
    }
  }

  Future<void> _load({required bool reset}) async {
    if (reset) {
      setState(() {
        _loading = true;
        _error = null;
        _page = 1;
      });
    } else {
      setState(() => _loadingMore = true);
    }

    final nextPage = reset ? 1 : _page + 1;
    try {
      final res = await ref.read(policyRepositoryProvider).listPolicies(
            page: nextPage,
            limit: 20,
            search: _searchCtrl.text,
            status: _status.isEmpty ? null : _status,
            planId: _planId,
          );
      if (!mounted) return;
      setState(() {
        _items = reset ? res.items : [..._items, ...res.items];
        _page = res.page;
        _hasMore = res.hasMore;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } finally {
      if (mounted) {
        setState(() {
          _loading = false;
          _loadingMore = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final plansAsync = ref.watch(plansProvider);
    final body = Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              NbTextField(
                label: 'Search policies',
                hint: 'Policy number or customer name',
                controller: _searchCtrl,
                textInputAction: TextInputAction.search,
                onSubmitted: (_) => _load(reset: true),
                suffixIcon: IconButton(
                  icon: const Icon(LucideIcons.search, size: 18),
                  onPressed: () => _load(reset: true),
                ),
              ),
              const SizedBox(height: 10),
              if (plansAsync.value != null && plansAsync.value!.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: NbSelect<int?>(
                    label: 'Filter by plan',
                    value: _planId,
                    options: [
                      const NbSelectOption<int?>(value: null, label: 'All plans'),
                      ...plansAsync.value!.map(
                        (p) => NbSelectOption<int?>(
                          value: p.id,
                          label: p.name,
                        ),
                      ),
                    ],
                    onChanged: (v) {
                      setState(() => _planId = v);
                      _load(reset: true);
                    },
                  ),
                ),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    for (final s in const [
                      ('', 'All'),
                      ('IN_FORCE', 'In force'),
                      ('LAPSED', 'Lapsed'),
                      ('PAID_UP', 'Paid-up'),
                      ('MATURED', 'Matured'),
                      ('SURRENDERED', 'Surrendered'),
                    ])
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ChoiceChip(
                          label: Text(s.$2),
                          selected: _status == s.$1,
                          selectedColor: NbColors.marigold,
                          backgroundColor: NbColors.surface,
                          side: const BorderSide(color: NbColors.ink, width: 2),
                          onSelected: (_) {
                            setState(() => _status = s.$1);
                            _load(reset: true);
                          },
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: () => _load(reset: true),
            child: _buildList(),
          ),
        ),
      ],
    );

    if (widget.embedded) return body;
    return Scaffold(
      appBar: AppBar(title: const Text('Policies')),
      body: SafeArea(child: body),
    );
  }

  Widget _buildList() {
    if (_loading) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: const [NbSkeleton(count: 4)],
      );
    }
    if (_error != null) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          NbErrorState(
            message: _error!.message,
            isOffline: _error!.isOffline,
            onRetry: () => _load(reset: true),
          ),
        ],
      );
    }
    if (_items.isEmpty) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: const [
          NbEmpty(
            title: 'No policies found',
            message: 'No issued policies match your current filters.',
          ),
        ],
      );
    }

    return ListView.builder(
      controller: _scrollCtrl,
      padding: const EdgeInsets.all(16),
      itemCount: _items.length + (_loadingMore ? 1 : 0),
      itemBuilder: (context, index) {
        if (index >= _items.length) {
          return const Padding(
            padding: EdgeInsets.all(16),
            child: Center(child: CircularProgressIndicator()),
          );
        }
        final p = _items[index];
        return NbAnimateEntry(
          index: index,
          child: Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: NbCard(
              onTap: () => context.push('/policies/${p.id}'),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        p.policyNumber,
                        style: nbHeroNumberStyle(fontSize: 19),
                      ),
                    ),
                    NbChip(status: p.status),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  p.plan.name,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                if (p.proposer != null && p.proposer!.fullName.isNotEmpty)
                  Text(
                    p.proposer!.fullName,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 12,
                  runSpacing: 4,
                  children: [
                    Text(
                      'Cover: ${NbFormatters.inrCompact(p.sumAssured)}',
                      style: nbTabularStyle(fontWeight: FontWeight.w700),
                    ),
                    Text(
                      'Instalment: ${NbFormatters.inr(p.installmentAmount)} (${NbFormatters.humanizeEnum(p.paymentMode)})',
                      style: nbTabularStyle(fontSize: 13.5),
                    ),
                  ],
                ),
                  if (p.nextDue != null) ...[
                    const SizedBox(height: 6),
                    Text(
                      'Next due: ${NbFormatters.dateLabel(p.nextDue!.dueDate)} (${NbFormatters.inr(p.nextDue!.amount)})',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: NbColors.cobalt,
                            fontWeight: FontWeight.w700,
                          ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}
