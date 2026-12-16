import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/utils/launcher_helper.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../data/proposal_models.dart';
import '../data/proposal_repository.dart';

class CustomersProposalsScreen extends ConsumerStatefulWidget {
  final int initialSegment;
  final bool embedded;

  const CustomersProposalsScreen({
    super.key,
    this.initialSegment = 0,
    this.embedded = false,
  });

  @override
  ConsumerState<CustomersProposalsScreen> createState() =>
      _CustomersProposalsScreenState();
}

class _CustomersProposalsScreenState
    extends ConsumerState<CustomersProposalsScreen> {
  late int _segment = widget.initialSegment;
  final _searchCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();

  String _proposalStatus = '';
  bool _loading = true;
  bool _loadingMore = false;
  ApiException? _error;
  int _page = 1;
  bool _hasMore = false;

  List<ProposerSummary> _customers = const [];
  List<ProposalSummary> _proposals = const [];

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

    final repo = ref.read(proposalRepositoryProvider);
    final nextPage = reset ? 1 : _page + 1;

    try {
      if (_segment == 0) {
        final res = await repo.listProposers(
          page: nextPage,
          limit: 20,
          search: _searchCtrl.text,
        );
        if (!mounted) return;
        setState(() {
          _customers = reset ? res.items : [..._customers, ...res.items];
          _page = res.page;
          _hasMore = res.hasMore;
        });
      } else {
        final res = await repo.listProposals(
          page: nextPage,
          limit: 20,
          search: _searchCtrl.text,
          status: _proposalStatus.isEmpty ? null : _proposalStatus,
        );
        if (!mounted) return;
        setState(() {
          _proposals = reset ? res.items : [..._proposals, ...res.items];
          _page = res.page;
          _hasMore = res.hasMore;
        });
      }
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
    final content = Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: NbButton(
                      label: 'Customers',
                      compact: true,
                      variant: _segment == 0
                          ? NbButtonVariant.accent
                          : NbButtonVariant.secondary,
                      onPressed: () {
                        if (_segment != 0) {
                          setState(() => _segment = 0);
                          _load(reset: true);
                        }
                      },
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: NbButton(
                      label: 'Proposals',
                      compact: true,
                      variant: _segment == 1
                          ? NbButtonVariant.accent
                          : NbButtonVariant.secondary,
                      onPressed: () {
                        if (_segment != 1) {
                          setState(() => _segment = 1);
                          _load(reset: true);
                        }
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Expanded(
                    child: NbTextField(
                      label: _segment == 0
                          ? 'Search customers'
                          : 'Search proposals',
                      hint: 'Name, mobile, or number',
                      controller: _searchCtrl,
                      textInputAction: TextInputAction.search,
                      onSubmitted: (_) => _load(reset: true),
                      suffixIcon: IconButton(
                        icon: const Icon(LucideIcons.search, size: 18),
                        onPressed: () => _load(reset: true),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  NbButton(
                    label: 'New',
                    icon: LucideIcons.plus,
                    fullWidth: false,
                    compact: true,
                    onPressed: () async {
                      final created = await context.push<bool>('/proposals/new');
                      if (created == true) _load(reset: true);
                    },
                  ),
                ],
              ),
              if (_segment == 1) ...[
                const SizedBox(height: 10),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      for (final s in const [
                        ('', 'All'),
                        ('PENDING', 'Pending'),
                        ('APPROVED', 'Approved'),
                        ('DECLINED', 'Declined'),
                        ('ISSUED', 'Issued'),
                      ])
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            label: Text(s.$2),
                            selected: _proposalStatus == s.$1,
                            selectedColor: NbColors.marigold,
                            backgroundColor: NbColors.surface,
                            side: const BorderSide(
                              color: NbColors.ink,
                              width: 2,
                            ),
                            onSelected: (_) {
                              setState(() => _proposalStatus = s.$1);
                              _load(reset: true);
                            },
                          ),
                        ),
                    ],
                  ),
                ),
              ],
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

    if (widget.embedded) return content;
    return Scaffold(
      appBar: AppBar(
        title: Text(_segment == 0 ? 'Customers' : 'My proposals'),
      ),
      body: SafeArea(child: content),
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

    if (_segment == 0) {
      if (_customers.isEmpty) {
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            NbEmpty(
              title: 'No customers found',
              message: 'Create a proposal to onboard your first customer.',
              actionLabel: 'New proposal',
              onAction: () => context.push('/proposals/new'),
            ),
          ],
        );
      }
      return ListView.builder(
        controller: _scrollCtrl,
        padding: const EdgeInsets.all(16),
        itemCount: _customers.length + (_loadingMore ? 1 : 0),
        itemBuilder: (context, index) {
          if (index >= _customers.length) {
            return const Padding(
              padding: EdgeInsets.all(16),
              child: Center(child: CircularProgressIndicator()),
            );
          }
          final c = _customers[index];
          return NbAnimateEntry(
            index: index,
            child: Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: NbCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            c.fullName,
                            style: Theme.of(context).textTheme.titleLarge,
                          ),
                        ),
                        if (c.tobaccoUse)
                          const NbChip(
                            status: 'PENDING',
                            labelOverride: 'Tobacco',
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      c.pan.trim().isNotEmpty
                          ? 'Mobile: ${c.mobile} · PAN: ${NbFormatters.maskPan(c.pan)}'
                          : 'Mobile: ${c.mobile}',
                    ),
                    Text(
                      'DOB: ${NbFormatters.dateLabel(c.dateOfBirth)} · ${c.occupation}',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: NbButton(
                            label: 'Call',
                            icon: LucideIcons.phone,
                            compact: true,
                            variant: NbButtonVariant.mint,
                            onPressed: () => LauncherHelper.callPhone(
                              c.mobile,
                              context: context,
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: NbButton(
                            label: 'SMS',
                            icon: LucideIcons.messageSquare,
                            compact: true,
                            variant: NbButtonVariant.secondary,
                            onPressed: () => LauncherHelper.sendSms(
                              c.mobile,
                              context: context,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      );
    }

    if (_proposals.isEmpty) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          NbEmpty(
            title: 'No proposals yet',
            message: 'Start a 4-step proposal to submit for underwriting.',
            actionLabel: 'New proposal',
            onAction: () => context.push('/proposals/new'),
          ),
        ],
      );
    }

    return ListView.builder(
      controller: _scrollCtrl,
      padding: const EdgeInsets.all(16),
      itemCount: _proposals.length + (_loadingMore ? 1 : 0),
      itemBuilder: (context, index) {
        if (index >= _proposals.length) {
          return const Padding(
            padding: EdgeInsets.all(16),
            child: Center(child: CircularProgressIndicator()),
          );
        }
        final p = _proposals[index];
        return NbAnimateEntry(
          index: index,
          child: Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: NbCard(
              onTap: () => context.push('/proposals/${p.id}'),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          p.proposalNumber,
                          style: nbHeroNumberStyle(fontSize: 18),
                        ),
                      ),
                      NbChip(status: p.status),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '${p.proposerName} · ${p.planName}',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Cover: ${NbFormatters.inrCompact(p.sumAssured)} · ${p.termYears} yrs · ${NbFormatters.humanizeEnum(p.paymentMode)}',
                    style: nbTabularStyle(fontSize: 13.5),
                  ),
                  if (p.installmentAmount > 0)
                    Text(
                      'Instalment: ${NbFormatters.inr(p.installmentAmount)}',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}
