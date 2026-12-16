import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/utils/launcher_helper.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../../payments/widgets/receipt_detail_sheet.dart';
import '../data/policy_models.dart';
import '../data/policy_repository.dart';

class PolicyReceiptsScreen extends ConsumerStatefulWidget {
  final int policyId;

  const PolicyReceiptsScreen({super.key, required this.policyId});

  @override
  ConsumerState<PolicyReceiptsScreen> createState() =>
      _PolicyReceiptsScreenState();
}

class _PolicyReceiptsScreenState extends ConsumerState<PolicyReceiptsScreen> {
  List<ReceiptItem> _items = const [];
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
          .getPolicyReceipts(widget.policyId);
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
      appBar: AppBar(title: const Text('Receipts')),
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
                              title: 'No receipts yet',
                              message: 'No payment receipts recorded for this policy.',
                            )
                          : Column(
                              children: _items
                                  .map(
                                    (r) => Padding(
                                      padding: const EdgeInsets.only(bottom: 12),
                                      child: NbCard(
                                        onTap: () => showReceiptDetailSheet(
                                          context,
                                          receiptId: r.id,
                                          fallback: r,
                                        ),
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Row(
                                              children: [
                                                Expanded(
                                                  child: Text(
                                                    r.receiptNumber,
                                                    style: nbHeroNumberStyle(
                                                      fontSize: 18,
                                                    ),
                                                  ),
                                                ),
                                                NbChip(
                                                  status: r.amount < 0
                                                      ? 'REVERSED'
                                                      : r.receiptType,
                                                ),
                                              ],
                                            ),
                                            const SizedBox(height: 6),
                                            Text(
                                              NbFormatters.inr(r.amount),
                                              style: nbHeroNumberStyle(
                                                fontSize: 22,
                                              ),
                                            ),
                                            Text(
                                              '${NbFormatters.humanizeEnum(r.paymentMethod)} · ${NbFormatters.dateLabel(r.receiptDate)}',
                                              style: Theme.of(context)
                                                  .textTheme
                                                  .bodySmall,
                                            ),
                                            if (r.referenceNumber != null &&
                                                r.referenceNumber!.isNotEmpty)
                                              Text(
                                                'Ref: ${r.referenceNumber}',
                                                style: Theme.of(context)
                                                    .textTheme
                                                    .bodySmall,
                                              ),
                                            if (r.reversalReason != null &&
                                                r.reversalReason!.isNotEmpty)
                                              Text(
                                                'Reversal reason: ${r.reversalReason}',
                                                style: Theme.of(context)
                                                    .textTheme
                                                    .bodySmall,
                                              ),
                                            const SizedBox(height: 10),
                                            Row(
                                              children: [
                                                Expanded(
                                                  child: NbButton(
                                                    label: 'View details',
                                                    icon: LucideIcons.fileText,
                                                    compact: true,
                                                    variant: NbButtonVariant
                                                        .primary,
                                                    onPressed: () =>
                                                        showReceiptDetailSheet(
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
                                                    variant: NbButtonVariant
                                                        .secondary,
                                                    onPressed: () =>
                                                        LauncherHelper
                                                            .shareTextReceipt(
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
                                  )
                                  .toList(),
                            )),
            ),
          ),
        ),
      ),
    );
  }
}
