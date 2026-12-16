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
import '../../policies/data/policy_models.dart';
import '../data/payment_models.dart';
import '../data/payment_repository.dart';

/// Shows full receipt details (`GET /receipts/:id`), reversal cross-links, and
/// allocated instalments (matching web `/receipts/[id]`).
Future<void> showReceiptDetailSheet(
  BuildContext context, {
  required int receiptId,
  ReceiptItem? fallback,
}) {
  return showNbSheet<void>(
    context: context,
    title: fallback?.receiptNumber ?? 'Receipt #$receiptId',
    child: _ReceiptDetailSheetBody(
      receiptId: receiptId,
      fallback: fallback,
    ),
  );
}

class _ReceiptDetailSheetBody extends ConsumerStatefulWidget {
  final int receiptId;
  final ReceiptItem? fallback;

  const _ReceiptDetailSheetBody({
    required this.receiptId,
    this.fallback,
  });

  @override
  ConsumerState<_ReceiptDetailSheetBody> createState() =>
      _ReceiptDetailSheetBodyState();
}

class _ReceiptDetailSheetBodyState
    extends ConsumerState<_ReceiptDetailSheetBody> {
  ReceiptDetail? _detail;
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
      final res =
          await ref.read(paymentRepositoryProvider).getReceipt(widget.receiptId);
      if (!mounted) return;
      setState(() => _detail = res);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = ApiException.fromError(
          e,
          fallback: 'Could not load receipt details.',
        );
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const NbSkeleton(count: 2, height: 80);
    }
    if (_error != null && _detail == null && widget.fallback == null) {
      return NbErrorState(
        message: _error!.message,
        isOffline: _error!.isOffline,
        onRetry: _load,
      );
    }

    final detail = _detail;
    final r = detail?.receipt ?? widget.fallback!;
    final isReversal = r.receiptType.toUpperCase() == 'REVERSAL' || r.amount < 0;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        NbCard(
          color: isReversal ? NbColors.coral.withValues(alpha: 0.22) : NbColors.mint.withValues(alpha: 0.25),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      r.receiptNumber,
                      style: nbHeroNumberStyle(fontSize: 20),
                    ),
                  ),
                  NbChip(status: isReversal ? 'REVERSED' : r.receiptType),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                NbFormatters.inr(r.amount),
                style: nbHeroNumberStyle(fontSize: 24),
              ),
              const SizedBox(height: 4),
              Text(
                'Receipt Date: ${NbFormatters.dateLabel(r.receiptDate)}',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        NbCard(
          color: NbColors.subtleSurface,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (r.policyNumber != null && r.policyNumber!.isNotEmpty)
                _metaRow(
                  'Policy',
                  r.policyNumber!,
                  onTap: r.policyId > 0
                      ? () {
                          Navigator.of(context).pop();
                          context.push('/policies/${r.policyId}');
                        }
                      : null,
                )
              else
                _metaRow('Policy', 'First premium (proposal)'),
              if (detail?.proposerName != null &&
                  detail!.proposerName!.isNotEmpty)
                _metaRow('Customer', detail.proposerName!),
              _metaRow(
                'Method',
                '${NbFormatters.humanizeEnum(r.paymentMethod)}${r.referenceNumber != null && r.referenceNumber!.isNotEmpty ? ' (${r.referenceNumber})' : ''}',
              ),
              if (detail?.createdByName != null &&
                  detail!.createdByName!.isNotEmpty)
                _metaRow('Recorded by', detail.createdByName!),
              if (r.reversalReason != null && r.reversalReason!.isNotEmpty)
                _metaRow('Reason', r.reversalReason!),
              if (r.reversedReceiptId != null)
                _metaRow(
                  'Reverses',
                  detail?.reversesReceiptNumber ?? '#${r.reversedReceiptId}',
                  onTap: () {
                    final parentCtx = Navigator.of(context).context;
                    Navigator.of(context).pop();
                    showReceiptDetailSheet(
                      parentCtx,
                      receiptId: r.reversedReceiptId!,
                    );
                  },
                ),
              if (detail?.reversedById != null)
                _metaRow(
                  'Reversed by',
                  detail!.reversedByNumber ?? '#${detail.reversedById}',
                  highlightColor: NbColors.coral,
                  onTap: () {
                    final parentCtx = Navigator.of(context).context;
                    Navigator.of(context).pop();
                    showReceiptDetailSheet(
                      parentCtx,
                      receiptId: detail.reversedById!,
                    );
                  },
                ),
            ],
          ),
        ),
        if (detail != null && detail.allocations.isNotEmpty) ...[
          const SizedBox(height: 12),
          NbCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Allocated instalments',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 8),
                ...detail.allocations.map(
                  (a) => Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Instalment #${a.installmentNumber}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                'Due ${NbFormatters.dateLabel(a.dueDate)}',
                                style: Theme.of(context).textTheme.bodySmall,
                              ),
                            ],
                          ),
                        ),
                        NbChip(status: a.status),
                        const SizedBox(width: 8),
                        Text(
                          NbFormatters.inr(a.amount),
                          style: nbTabularStyle(fontWeight: FontWeight.w800),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 14),
        NbButton(
          label: 'Share receipt',
          icon: LucideIcons.share2,
          variant: NbButtonVariant.secondary,
          onPressed: () => LauncherHelper.shareTextReceipt(
            context,
            title: r.receiptNumber,
            text: r.toShareText(),
          ),
        ),
      ],
    );
  }

  Widget _metaRow(
    String label,
    String value, {
    VoidCallback? onTap,
    Color? highlightColor,
  }) {
    final valueWidget = Text(
      value,
      style: TextStyle(
        fontWeight: FontWeight.w800,
        color: highlightColor ?? (onTap != null ? NbColors.cobalt : NbColors.ink),
        decoration: onTap != null ? TextDecoration.underline : null,
      ),
    );
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 108,
            child: Text(
              label,
              style: TextStyle(
                fontWeight: FontWeight.w700,
                color: NbColors.ink.withValues(alpha: 0.65),
              ),
            ),
          ),
          Expanded(
            child: onTap != null
                ? InkWell(onTap: onTap, child: valueWidget)
                : valueWidget,
          ),
        ],
      ),
    );
  }
}
