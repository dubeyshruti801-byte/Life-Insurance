import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../data/policy_models.dart';
import '../data/policy_repository.dart';

class RevivalScreen extends ConsumerStatefulWidget {
  final int policyId;

  const RevivalScreen({super.key, required this.policyId});

  @override
  ConsumerState<RevivalScreen> createState() => _RevivalScreenState();
}

class _RevivalScreenState extends ConsumerState<RevivalScreen> {
  RevivalQuote? _quote;
  List<RevivalRequestItem> _requests = const [];
  bool _loading = true;
  bool _submitting = false;
  ApiException? _error;

  bool _healthAccepted = false;
  final _healthCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _healthCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    final repo = ref.read(policyRepositoryProvider);
    try {
      RevivalQuote? q;
      try {
        q = await repo.getRevivalQuote(widget.policyId);
      } on ApiException catch (e) {
        if (!e.isBusinessRule && !e.isNotFound) rethrow;
        q = RevivalQuote(
          eligible: false,
          reason: e.message,
          arrears: 0,
          interest: 0,
          total: 0,
          daysOverdue: 0,
          healthDeclarationRequired: false,
          steps: const [],
        );
      }
      final list = await repo.listRevivals(widget.policyId);
      if (!mounted) return;
      setState(() {
        _quote = q;
        _requests = list;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = ApiException.fromError(
          e,
          fallback: 'Could not load revival quote. Please try again.',
        );
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _submitRevival() async {
    final q = _quote;
    if (q == null) return;
    if (q.healthDeclarationRequired &&
        (!_healthAccepted || _healthCtrl.text.trim().isEmpty)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Enter the good-health declaration and tick the confirmation box.',
          ),
        ),
      );
      return;
    }

    setState(() => _submitting = true);
    try {
      await ref.read(policyRepositoryProvider).requestRevival(
            policyId: widget.policyId,
            healthDeclarationAccepted: _healthAccepted,
            healthDeclarationText: _healthCtrl.text,
          );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Revival request submitted')),
      );
      await _load();
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.message)),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not submit revival request. Please retry.')),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Policy revival (FR-15)')),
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
                      : Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            if (_quote != null && _quote!.eligible) ...[
                              NbCard(
                                color: NbColors.marigold,
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'Total revival amount',
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleMedium,
                                    ),
                                    const SizedBox(height: 6),
                                    Text(
                                      NbFormatters.inr(_quote!.total),
                                      style: nbHeroNumberStyle(fontSize: 30),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      'Arrears ${NbFormatters.inr(_quote!.arrears)} + 9% p.a. interest ${NbFormatters.inr(_quote!.interest)} (${_quote!.daysOverdue} days)',
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(height: 12),
                              NbBreakdown(
                                title: 'Show your working',
                                subtitle: 'BR-09 revival formula',
                                steps: _quote!.steps,
                                initiallyExpanded: true,
                              ),
                              const SizedBox(height: 14),
                              if (_requests.any((r) =>
                                  r.status.toUpperCase() == 'PENDING' ||
                                  r.status.toUpperCase() == 'APPROVED'))
                                NbAnimateEntry(
                                  index: 1,
                                  child: NbCard(
                                    color: NbColors.lilac,
                                    child: Row(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        const Icon(LucideIcons.clock, size: 22),
                                        const SizedBox(width: 10),
                                        Expanded(
                                          child: Text(
                                            _requests.any((r) =>
                                                    r.status.toUpperCase() ==
                                                    'APPROVED')
                                                ? 'Revival approved! Visit a Cashier desk to complete payment and restore policy IN_FORCE (G9 / BR-09).'
                                                : 'A revival request is pending Underwriter review.',
                                            style: const TextStyle(
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                )
                              else
                                NbAnimateEntry(
                                  index: 1,
                                  child: NbCard(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.stretch,
                                      children: [
                                        Text(
                                          'Request revival',
                                          style: Theme.of(context)
                                              .textTheme
                                              .titleLarge,
                                        ),
                                        if (_quote!.healthDeclarationRequired) ...[
                                          const SizedBox(height: 8),
                                          const NbChip(
                                            status: 'PENDING',
                                            labelOverride:
                                                'Good-health declaration required (>180 days)',
                                          ),
                                          const SizedBox(height: 10),
                                          NbTextField(
                                            label: 'Health declaration statement',
                                            hint:
                                                'I confirm the life assured is in good health…',
                                            controller: _healthCtrl,
                                            maxLines: 3,
                                          ),
                                          const SizedBox(height: 8),
                                          CheckboxListTile(
                                            contentPadding: EdgeInsets.zero,
                                            value: _healthAccepted,
                                            onChanged: (v) => setState(
                                              () => _healthAccepted = v ?? false,
                                            ),
                                            title: const Text(
                                              'I declare the proposer is in good health',
                                              style: TextStyle(
                                                fontWeight: FontWeight.w700,
                                              ),
                                            ),
                                          ),
                                        ],
                                        const SizedBox(height: 12),
                                        NbButton(
                                          label: 'Submit revival request',
                                          icon: LucideIcons.rotateCcw,
                                          loading: _submitting,
                                          onPressed: _submitRevival,
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                            ] else if (_quote != null) ...[
                              NbEmpty(
                                title: 'Revival quote unavailable',
                                message: _quote!.reason ??
                                    'Only lapsed policies within 2 years can be revived.',
                                icon: LucideIcons.info,
                              ),
                            ],
                            const SizedBox(height: 14),
                            Text(
                              'Revival requests',
                              style: Theme.of(context).textTheme.titleLarge,
                            ),
                            const SizedBox(height: 8),
                            if (_requests.isEmpty)
                              const NbEmpty(
                                title: 'No revival requests',
                                message: 'No revival requests recorded yet.',
                              )
                            else
                              ..._requests.map(
                                (r) => Padding(
                                  padding: const EdgeInsets.only(bottom: 10),
                                  child: NbCard(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            Expanded(
                                              child: Text(
                                                NbFormatters.inr(r.totalAmount),
                                                style: nbHeroNumberStyle(
                                                  fontSize: 20,
                                                ),
                                              ),
                                            ),
                                            NbChip(status: r.status),
                                          ],
                                        ),
                                        if (r.requestedAt != null)
                                          Text(
                                            'Requested: ${NbFormatters.dateLabel(r.requestedAt)}',
                                            style: Theme.of(context)
                                                .textTheme
                                                .bodySmall,
                                          ),
                                        if (r.decisionReason != null &&
                                            r.decisionReason!.isNotEmpty)
                                          Text('Note: ${r.decisionReason}'),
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
