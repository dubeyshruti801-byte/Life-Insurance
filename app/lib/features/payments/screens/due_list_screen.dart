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
import '../../auth/providers/auth_provider.dart';
import '../../policies/data/policy_models.dart';
import '../../policies/data/policy_repository.dart';
import '../../quote/data/quote_repository.dart';
import '../data/payment_models.dart';
import '../data/payment_repository.dart';
import '../widgets/receipt_detail_sheet.dart';

class DueListScreen extends ConsumerStatefulWidget {
  final bool embedded;
  final bool showReceiptsSegment;
  final int initialSegment;

  const DueListScreen({
    super.key,
    this.embedded = false,
    this.showReceiptsSegment = false,
    this.initialSegment = 0,
  });

  @override
  ConsumerState<DueListScreen> createState() => _DueListScreenState();
}

class _DueListScreenState extends ConsumerState<DueListScreen> {
  final _scrollCtrl = ScrollController();
  final _searchCtrl = TextEditingController();

  int _segment = 0; // 0 = dues, 1 = receipts
  String _search = '';
  String _from = '';
  String _to = '';
  String _status = 'DUE';
  int? _planId;
  String _mode = '';
  String _receiptType = '';
  String _receiptFrom = '';
  String _receiptTo = '';

  bool _loading = true;
  bool _loadingMore = false;
  ApiException? _error;
  int _page = 1;
  bool _hasMore = false;
  int _totalCount = 0;
  List<DueInstallmentItem> _items = const [];
  List<ReceiptItem> _receipts = const [];

  @override
  void initState() {
    super.initState();
    _segment = widget.showReceiptsSegment ? widget.initialSegment : 0;
    _scrollCtrl.addListener(_onScroll);
    _load(reset: true);
  }

  @override
  void dispose() {
    _scrollCtrl.dispose();
    _searchCtrl.dispose();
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

    final repo = ref.read(paymentRepositoryProvider);
    final nextPage = reset ? 1 : _page + 1;
    try {
      if (_segment == 0) {
        final res = await repo.listInstallments(
          page: nextPage,
          limit: 20,
          from: _from.isEmpty ? null : _from,
          to: _to.isEmpty ? null : _to,
          status: _status.isEmpty ? null : _status,
          planId: _planId,
          mode: _mode.isEmpty ? null : _mode,
          search: _search,
        );
        if (!mounted) return;
        setState(() {
          _items = reset ? res.items : [..._items, ...res.items];
          _page = res.page;
          _totalCount = res.total;
          _hasMore = res.hasMore;
        });
      } else {
        final res = await repo.listReceipts(
          page: nextPage,
          limit: 20,
          search: _search,
          receiptType: _receiptType.isEmpty ? null : _receiptType,
          from: _receiptFrom.isEmpty ? null : _receiptFrom,
          to: _receiptTo.isEmpty ? null : _receiptTo,
        );
        if (!mounted) return;
        setState(() {
          _receipts = reset ? res.items : [..._receipts, ...res.items];
          _page = res.page;
          _totalCount = res.total;
          _hasMore = res.hasMore;
        });
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = ApiException.fromError(
          e,
          fallback: _segment == 1
              ? 'Could not load receipts. Please try again.'
              : 'Could not load due instalments. Please try again.',
        );
      });
    } finally {
      if (mounted) {
        setState(() {
          _loading = false;
          _loadingMore = false;
        });
      }
    }
  }

  Future<void> _contactCustomer(
    DueInstallmentItem item, {
    required bool sms,
  }) async {
    String? mobile = item.proposerMobile;
    if (mobile == null || mobile.isEmpty) {
      try {
        final p =
            await ref.read(policyRepositoryProvider).getPolicy(item.policyId);
        mobile = p.proposer?.mobile;
      } catch (_) {}
    }
    if (!mounted) return;
    if (mobile == null || mobile.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('No mobile number on file for customer')),
      );
      return;
    }
    if (sms) {
      await LauncherHelper.sendSms(
        mobile,
        body:
            'Reminder: Premium ${NbFormatters.inr(item.amount)} for policy ${item.policyNumber} was due on ${NbFormatters.dateLabel(item.dueDate)}.',
        context: context,
      );
    } else {
      await LauncherHelper.callPhone(mobile, context: context);
    }
  }

  void _openFilters() {
    final plans = ref.read(plansProvider).value ?? const [];
    showNbSheet<void>(
      context: context,
      title: 'Filter dues (FR-11)',
      child: StatefulBuilder(
        builder: (ctx, setModalState) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              NbDateField(
                label: 'Due date from',
                valueIso: _from,
                onSelected: (v) => setModalState(() => _from = v),
              ),
              const SizedBox(height: 10),
              NbDateField(
                label: 'Due date to',
                valueIso: _to,
                onSelected: (v) => setModalState(() => _to = v),
              ),
              const SizedBox(height: 10),
              NbSelect<String>(
                label: 'Status',
                value: _status,
                options: const [
                  NbSelectOption(value: '', label: 'All'),
                  NbSelectOption(value: 'DUE', label: 'Due'),
                  NbSelectOption(value: 'PAID', label: 'Paid'),
                ],
                onChanged: (v) {
                  if (v != null) setModalState(() => _status = v);
                },
              ),
              const SizedBox(height: 10),
              if (plans.isNotEmpty) ...[
                NbSelect<int?>(
                  label: 'Plan',
                  value: _planId,
                  options: [
                    const NbSelectOption<int?>(value: null, label: 'All plans'),
                    ...plans.map(
                      (p) => NbSelectOption<int?>(value: p.id, label: p.name),
                    ),
                  ],
                  onChanged: (v) => setModalState(() => _planId = v),
                ),
                const SizedBox(height: 10),
              ],
              NbSelect<String>(
                label: 'Payment mode',
                value: _mode,
                options: const [
                  NbSelectOption(value: '', label: 'All modes'),
                  NbSelectOption(value: 'YEARLY', label: 'Yearly'),
                  NbSelectOption(value: 'HALF_YEARLY', label: 'Half-yearly'),
                  NbSelectOption(value: 'QUARTERLY', label: 'Quarterly'),
                  NbSelectOption(value: 'MONTHLY', label: 'Monthly'),
                ],
                onChanged: (v) {
                  if (v != null) setModalState(() => _mode = v);
                },
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: NbButton(
                      label: 'Reset',
                      variant: NbButtonVariant.secondary,
                      onPressed: () {
                        setState(() {
                          _from = '';
                          _to = '';
                          _status = 'DUE';
                          _planId = null;
                          _mode = '';
                        });
                        Navigator.of(ctx).pop();
                        _load(reset: true);
                      },
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: NbButton(
                      label: 'Apply',
                      onPressed: () {
                        setState(() {});
                        Navigator.of(ctx).pop();
                        _load(reset: true);
                      },
                    ),
                  ),
                ],
              ),
            ],
          );
        },
      ),
    );
  }

  void _openReceiptFilters() {
    showNbSheet<void>(
      context: context,
      title: 'Filter receipts',
      child: StatefulBuilder(
        builder: (ctx, setModalState) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              NbSelect<String>(
                label: 'Receipt type',
                value: _receiptType,
                options: const [
                  NbSelectOption(value: '', label: 'All types'),
                  NbSelectOption(value: 'FIRST_PREMIUM', label: 'First premium'),
                  NbSelectOption(value: 'RENEWAL', label: 'Renewal'),
                  NbSelectOption(value: 'REVIVAL', label: 'Revival'),
                  NbSelectOption(value: 'REVERSAL', label: 'Reversal'),
                ],
                onChanged: (v) {
                  if (v != null) setModalState(() => _receiptType = v);
                },
              ),
              const SizedBox(height: 10),
              NbDateField(
                label: 'Receipt date from',
                valueIso: _receiptFrom,
                onSelected: (v) => setModalState(() => _receiptFrom = v),
              ),
              const SizedBox(height: 10),
              NbDateField(
                label: 'Receipt date to',
                valueIso: _receiptTo,
                onSelected: (v) => setModalState(() => _receiptTo = v),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: NbButton(
                      label: 'Reset',
                      variant: NbButtonVariant.secondary,
                      onPressed: () {
                        setState(() {
                          _receiptType = '';
                          _receiptFrom = '';
                          _receiptTo = '';
                        });
                        Navigator.of(ctx).pop();
                        _load(reset: true);
                      },
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: NbButton(
                      label: 'Apply',
                      onPressed: () {
                        setState(() {});
                        Navigator.of(ctx).pop();
                        _load(reset: true);
                      },
                    ),
                  ),
                ],
              ),
            ],
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider).user;
    final isAgent = user?.isAgent == true;
    final listedTotal = _segment == 0
        ? _items.fold<double>(0, (s, item) => s + item.amount)
        : _receipts.fold<double>(0, (s, item) => s + item.amount);
    final listedRows = _segment == 0 ? _items.length : _receipts.length;

    final body = Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (widget.showReceiptsSegment) ...[
                Row(
                  children: [
                    Expanded(
                      child: NbButton(
                        label: 'Due instalments',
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
                        label: isAgent ? 'Receipts' : 'My receipts',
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
                const SizedBox(height: 10),
              ],
              NbTextField(
                label: _segment == 0 ? 'Search due list' : 'Search receipts',
                hint: _segment == 0
                    ? 'Policy #, customer, or plan'
                    : 'Receipt #, policy #, or customer',
                controller: _searchCtrl,
                textInputAction: TextInputAction.search,
                onSubmitted: (v) {
                  setState(() => _search = v);
                  _load(reset: true);
                },
                suffixIcon: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (_searchCtrl.text.isNotEmpty)
                      IconButton(
                        icon: const Icon(LucideIcons.x),
                        onPressed: () {
                          _searchCtrl.clear();
                          setState(() => _search = '');
                          _load(reset: true);
                        },
                      ),
                    IconButton(
                      icon: const Icon(LucideIcons.search),
                      onPressed: () {
                        setState(() => _search = _searchCtrl.text);
                        _load(reset: true);
                      },
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: NbButton(
                      label: _segment == 0 ? 'Filters' : 'Receipt filters',
                      icon: LucideIcons.slidersHorizontal,
                      compact: true,
                      variant: NbButtonVariant.secondary,
                      onPressed:
                          _segment == 0 ? _openFilters : _openReceiptFilters,
                    ),
                  ),
                  if (isAgent) ...[
                    const SizedBox(width: 10),
                    Expanded(
                      child: NbButton(
                        label: 'Record payment',
                        icon: LucideIcons.indianRupee,
                        compact: true,
                        variant: NbButtonVariant.mint,
                        onPressed: () async {
                          final paid =
                              await context.push<bool>('/receipts/new');
                          if (paid == true) _load(reset: true);
                        },
                      ),
                    ),
                  ],
                ],
              ),
              if (!_loading && _error == null && listedRows > 0) ...[
                const SizedBox(height: 10),
                NbCard(
                  color: NbColors.creamAlt,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 8,
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          'Showing $listedRows of $_totalCount',
                          style: Theme.of(context)
                              .textTheme
                              .bodySmall
                              ?.copyWith(fontWeight: FontWeight.w800),
                        ),
                      ),
                      Text(
                        'Total: ${NbFormatters.inr(listedTotal)}',
                        style: nbTabularStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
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
            child: _buildList(isAgent: isAgent),
          ),
        ),
      ],
    );

    if (widget.embedded) return body;
    return Scaffold(
      appBar: AppBar(title: Text(_segment == 1 ? 'Receipts' : 'Due list')),
      body: SafeArea(child: body),
    );
  }

  Widget _buildList({required bool isAgent}) {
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

    if (_segment == 1) {
      if (_receipts.isEmpty) {
        return ListView(
          padding: const EdgeInsets.all(16),
          children: const [
            NbEmpty(
              title: 'No receipts yet',
              message: 'No payment receipts match the active filters.',
            ),
          ],
        );
      }
      return ListView.builder(
        controller: _scrollCtrl,
        padding: const EdgeInsets.all(16),
        itemCount: _receipts.length + (_loadingMore ? 1 : 0),
        itemBuilder: (context, index) {
          if (index >= _receipts.length) {
            return const Padding(
              padding: EdgeInsets.all(16),
              child: Center(child: CircularProgressIndicator()),
            );
          }
          final r = _receipts[index];
          return NbAnimateEntry(
            index: index,
            child: Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: NbCard(
                onTap: () => showReceiptDetailSheet(
                  context,
                  receiptId: r.id,
                  fallback: r,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            r.receiptNumber,
                            style: nbHeroNumberStyle(fontSize: 18),
                          ),
                        ),
                        NbChip(
                          status: r.amount < 0 ? 'REVERSED' : r.receiptType,
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      NbFormatters.inr(r.amount),
                      style: nbHeroNumberStyle(fontSize: 22),
                    ),
                    Text(
                      '${r.policyNumber ?? 'First premium'} · ${NbFormatters.humanizeEnum(r.paymentMethod)} · ${NbFormatters.dateLabel(r.receiptDate)}',
                    ),
                    if (r.referenceNumber != null &&
                        r.referenceNumber!.isNotEmpty)
                      Text(
                        'Ref: ${r.referenceNumber}',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: NbButton(
                            label: 'View details',
                            icon: LucideIcons.fileText,
                            compact: true,
                            variant: NbButtonVariant.primary,
                            onPressed: () => showReceiptDetailSheet(
                              context,
                              receiptId: r.id,
                              fallback: r,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: NbButton(
                            label: 'Share receipt',
                            icon: LucideIcons.share2,
                            compact: true,
                            variant: NbButtonVariant.secondary,
                            onPressed: () => LauncherHelper.shareTextReceipt(
                              context,
                              title: r.receiptNumber,
                              text: r.toShareText(),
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

    if (_items.isEmpty) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: const [
          NbEmpty(
            title: 'No due instalments',
            message: 'No instalments match the selected filters.',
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
        final item = _items[index];
        return NbAnimateEntry(
          index: index,
          child: Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: NbCard(
              onTap: () => context.push('/policies/${item.policyId}'),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          item.policyNumber,
                          style: nbHeroNumberStyle(fontSize: 18),
                        ),
                      ),
                      NbChip(
                        status: item.lapseRisk == 'NONE'
                            ? item.status
                            : item.lapseRisk,
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '${item.proposerName} · ${item.planName}',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 4),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          item.installmentNumber > 0
                              ? 'Instalment #${item.installmentNumber} · Due ${NbFormatters.dateLabel(item.dueDate)}'
                              : 'Due: ${NbFormatters.dateLabel(item.dueDate)}',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        NbFormatters.inr(item.amount),
                        style: nbHeroNumberStyle(fontSize: 19),
                      ),
                    ],
                  ),
                  if (item.daysOverdue > 0) ...[
                    const SizedBox(height: 4),
                    Text(
                      '${item.daysOverdue} days overdue (${NbFormatters.humanizeEnum(item.paymentMode)})',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: NbColors.coral,
                            fontWeight: FontWeight.w800,
                          ),
                    ),
                  ],
                  if (isAgent) ...[
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: NbButton(
                            label: 'Call',
                            icon: LucideIcons.phone,
                            compact: true,
                            variant: NbButtonVariant.secondary,
                            onPressed: () =>
                                _contactCustomer(item, sms: false),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: NbButton(
                            label: 'SMS',
                            icon: LucideIcons.messageSquare,
                            compact: true,
                            variant: NbButtonVariant.secondary,
                            onPressed: () => _contactCustomer(item, sms: true),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: NbButton(
                            label: 'Pay',
                            icon: LucideIcons.indianRupee,
                            compact: true,
                            variant: NbButtonVariant.mint,
                            onPressed: () async {
                              final paid = await context.push<bool>(
                                '/receipts/new?policyId=${item.policyId}',
                              );
                              if (paid == true) _load(reset: true);
                            },
                          ),
                        ),
                      ],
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
