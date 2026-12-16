import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../data/claim_models.dart';
import '../data/claim_repository.dart';

class ClaimsListScreen extends ConsumerStatefulWidget {
  const ClaimsListScreen({super.key});

  @override
  ConsumerState<ClaimsListScreen> createState() => _ClaimsListScreenState();
}

class _ClaimsListScreenState extends ConsumerState<ClaimsListScreen> {
  String _status = '';
  bool _loading = true;
  ApiException? _error;
  List<DeathClaimItem> _items = const [];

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
      final res = await ref.read(claimRepositoryProvider).listClaims(
            status: _status.isEmpty ? null : _status,
          );
      if (!mounted) return;
      setState(() => _items = res.items);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _openDetail(int claimId) {
    showNbSheet<void>(
      context: context,
      title: 'Claim details',
      child: _ClaimDetailSheet(claimId: claimId),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Death claims (FR-20)')),
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  NbButton(
                    label: 'Register death claim',
                    icon: LucideIcons.fileWarning,
                    variant: NbButtonVariant.danger,
                    onPressed: () async {
                      final created = await context.push<bool>('/claims/new');
                      if (created == true) _load();
                    },
                  ),
                  const SizedBox(height: 10),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        for (final s in const [
                          ('', 'All'),
                          ('REGISTERED', 'Registered'),
                          ('APPROVED', 'Approved'),
                          ('REJECTED', 'Rejected'),
                        ])
                          Padding(
                            padding: const EdgeInsets.only(right: 8),
                            child: ChoiceChip(
                              label: Text(s.$2),
                              selected: _status == s.$1,
                              selectedColor: NbColors.marigold,
                              backgroundColor: NbColors.surface,
                              side: const BorderSide(
                                color: NbColors.ink,
                                width: 2,
                              ),
                              onSelected: (_) {
                                setState(() => _status = s.$1);
                                _load();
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
                onRefresh: _load,
                child: _loading
                    ? ListView(
                        padding: const EdgeInsets.all(16),
                        children: const [NbSkeleton(count: 3)],
                      )
                    : (_error != null
                        ? ListView(
                            padding: const EdgeInsets.all(16),
                            children: [
                              NbErrorState(
                                message: _error!.message,
                                isOffline: _error!.isOffline,
                                onRetry: _load,
                              ),
                            ],
                          )
                        : _items.isEmpty
                            ? ListView(
                                padding: const EdgeInsets.all(16),
                                children: [
                                  NbEmpty(
                                    title: 'No death claims',
                                    message:
                                        'Registered claims for your customers appear here.',
                                    actionLabel: 'Register claim',
                                    onAction: () => context.push('/claims/new'),
                                  ),
                                ],
                              )
                            : ListView.builder(
                                padding: const EdgeInsets.all(16),
                                itemCount: _items.length,
                                itemBuilder: (context, index) {
                                  final c = _items[index];
                                  return NbAnimateEntry(
                                    index: index,
                                    child: Padding(
                                      padding: const EdgeInsets.only(bottom: 12),
                                      child: NbCard(
                                        onTap: () => _openDetail(c.id),
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Row(
                                              children: [
                                                Expanded(
                                                  child: Text(
                                                    c.claimNumber,
                                                    style: nbHeroNumberStyle(
                                                      fontSize: 18,
                                                    ),
                                                  ),
                                                ),
                                                if (c.isEarlyClaim)
                                                  const Padding(
                                                    padding: EdgeInsets.only(
                                                      right: 6,
                                                    ),
                                                    child: NbChip(
                                                      status: 'EARLY',
                                                      labelOverride: 'Early',
                                                    ),
                                                  ),
                                                NbChip(status: c.status),
                                              ],
                                            ),
                                            const SizedBox(height: 6),
                                            Text(
                                              'Policy ${c.policyNumber} · DOD ${NbFormatters.dateLabel(c.dateOfDeath)}',
                                              style: Theme.of(context)
                                                  .textTheme
                                                  .titleMedium,
                                            ),
                                            Text(
                                              '${NbFormatters.humanizeEnum(c.causeCategory)}: ${c.causeOfDeath}',
                                              style: Theme.of(context)
                                                  .textTheme
                                                  .bodySmall,
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  );
                                },
                              )),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ClaimDetailSheet extends ConsumerWidget {
  final int claimId;

  const _ClaimDetailSheet({required this.claimId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return FutureBuilder<DeathClaimItem>(
      future: ref.read(claimRepositoryProvider).getClaim(claimId),
      builder: (context, snap) {
        if (snap.connectionState == ConnectionState.waiting) {
          return const NbSkeleton(count: 2);
        }
        if (snap.hasError) {
          return NbErrorState(
            message: ApiException.userMessage(
              snap.error ?? 'Unknown',
              fallback: 'Could not load claim details. Please try again.',
            ),
            isOffline: snap.error is ApiException &&
                (snap.error as ApiException).isOffline,
          );
        }
        final c = snap.data!;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    c.claimNumber,
                    style: nbHeroNumberStyle(fontSize: 22),
                  ),
                ),
                NbChip(status: c.status),
              ],
            ),
            const SizedBox(height: 8),
            Text('Policy: ${c.policyNumber}'),
            Text('Date of death: ${NbFormatters.dateLabel(c.dateOfDeath)}'),
            if (c.stateAtDeath != null)
              Text('State at death: ${NbFormatters.humanizeEnum(c.stateAtDeath)}'),
            const SizedBox(height: 10),
            NbBreakdown(
              title: 'Claim benefit preview',
              initiallyExpanded: true,
              steps: [
                NbBreakdownStep(
                  ruleCode: 'BR-14',
                  label: 'Gross claim amount',
                  value: NbFormatters.inr(c.grossAmount),
                ),
                NbBreakdownStep(
                  ruleCode: 'BR-13',
                  label: 'Loan & interest deduction',
                  value: '- ${NbFormatters.inr(c.loanOutstanding)}',
                ),
                NbBreakdownStep(
                  ruleCode: 'BR-14',
                  label: 'Net payable',
                  value: NbFormatters.inr(c.netPayable),
                ),
              ],
            ),
            if (c.payoutPreview.isNotEmpty) ...[
              const SizedBox(height: 12),
              Text(
                'Nominee payout split (BR-16)',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 6),
              ...c.payoutPreview.map(
                (p) => Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('${p.payeeName} (${p.sharePercent.toStringAsFixed(0)}%)'),
                      Text(
                        NbFormatters.inr(p.amount),
                        style: nbTabularStyle(fontWeight: FontWeight.w800),
                      ),
                    ],
                  ),
                ),
              ),
            ],
            if (c.decisionReason != null && c.decisionReason!.isNotEmpty) ...[
              const SizedBox(height: 10),
              Text('Decision note: ${c.decisionReason}'),
            ],
          ],
        );
      },
    );
  }
}
