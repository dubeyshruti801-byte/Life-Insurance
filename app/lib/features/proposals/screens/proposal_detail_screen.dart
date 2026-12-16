import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../data/proposal_models.dart';
import '../data/proposal_repository.dart';

class ProposalDetailScreen extends ConsumerStatefulWidget {
  final int proposalId;

  const ProposalDetailScreen({super.key, required this.proposalId});

  @override
  ConsumerState<ProposalDetailScreen> createState() =>
      _ProposalDetailScreenState();
}

class _ProposalDetailScreenState extends ConsumerState<ProposalDetailScreen> {
  ProposalDetail? _detail;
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
      final res = await ref
          .read(proposalRepositoryProvider)
          .getProposal(widget.proposalId);
      if (!mounted) return;
      setState(() => _detail = res);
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
      appBar: AppBar(title: const Text('Proposal status')),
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
                      : _buildContent(context, _detail!)),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildContent(BuildContext context, ProposalDetail detail) {
    final s = detail.summary;
    final statusUpper = s.status.toUpperCase();
    final isDeclined = statusUpper == 'DECLINED' || statusUpper == 'REJECTED';
    final isApproved = statusUpper == 'APPROVED' || statusUpper == 'ISSUED';
    final isIssued = statusUpper == 'ISSUED' || s.policyId != null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        NbAnimateEntry(
          index: 0,
          child: NbCard(
            color: NbColors.surface,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      s.proposalNumber,
                      style: nbHeroNumberStyle(fontSize: 24),
                    ),
                  ),
                  NbChip(status: s.status),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                '${s.proposerName} · ${s.planName}',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              Text(
                'Cover ${NbFormatters.inrCompact(s.sumAssured)} · ${s.termYears} yrs · ${NbFormatters.humanizeEnum(s.paymentMode)}',
              ),
              if (s.installmentAmount > 0)
                Text(
                  'Instalment: ${NbFormatters.inr(s.installmentAmount)} (Annual ${NbFormatters.inr(detail.annualPremium)})',
                  style: nbTabularStyle(fontWeight: FontWeight.w700),
                ),
              if (s.decisionReason != null && s.decisionReason!.isNotEmpty) ...[
                const SizedBox(height: 10),
                NbCard(
                  color: NbColors.coral.withValues(alpha: 0.2),
                  padding: const EdgeInsets.all(10),
                  child: Text('Decision reason: ${s.decisionReason}'),
                ),
              ],
            ],
          ),
        ),
        ),
        const SizedBox(height: 14),
        NbAnimateEntry(
          index: 1,
          child: NbCard(
            child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Lifecycle progress',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 12),
              NbStepFlowDiagram(
                title: 'Approval & issue pipeline',
                cardColor: NbColors.creamAlt,
                steps: [
                  const NbFlowStep(
                    title: '1. Submitted',
                    subtitle: 'Agent filed',
                    completed: true,
                  ),
                  NbFlowStep(
                    title: isDeclined ? '2. Declined' : '2. Decision',
                    subtitle: isDeclined
                        ? 'Review note'
                        : (isApproved ? 'Approved' : 'UW pending'),
                    completed: isApproved && !isDeclined,
                    active: !isApproved && !isDeclined,
                    color: isDeclined ? NbColors.coral : NbColors.subtleSurface,
                  ),
                  NbFlowStep(
                    title: '3. First Paid',
                    subtitle: 'Cashier receipt',
                    completed: s.hasFirstReceipt || isIssued,
                    active: isApproved && !s.hasFirstReceipt && !isIssued,
                  ),
                  NbFlowStep(
                    title: '4. Issued',
                    subtitle: 'Policy active',
                    completed: isIssued,
                    active: isApproved && s.hasFirstReceipt && !isIssued,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              _LifecycleRow(
                label: '1. Proposal submitted',
                done: true,
              ),
              _LifecycleRow(
                label: isDeclined
                    ? '2. Underwriter declined'
                    : '2. Underwriter decision',
                done: isApproved,
                rejected: isDeclined,
              ),
              _LifecycleRow(
                label: '3. First premium receipt (Cashier)',
                done: s.hasFirstReceipt || isIssued,
              ),
              _LifecycleRow(
                label: '4. Policy issued (Underwriter)',
                done: isIssued,
              ),
              if (s.policyId != null) ...[
                const SizedBox(height: 12),
                NbButton(
                  label: 'Open issued policy',
                  variant: NbButtonVariant.mint,
                  onPressed: () => context.push('/policies/${s.policyId}'),
                ),
              ],
            ],
          ),
        ),
        ),
        const SizedBox(height: 14),
        if (detail.proposer != null)
          NbAnimateEntry(
            index: 2,
            child: NbCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Proposer',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 8),
                  Text('Name: ${detail.proposer!.fullName}'),
                  Text('Mobile: ${detail.proposer!.mobile}'),
                  Text('PAN: ${NbFormatters.maskPan(detail.proposer!.pan)}'),
                  Text('Occupation: ${detail.proposer!.occupation}'),
                ],
              ),
            ),
          ),
        const SizedBox(height: 14),
        NbAnimateEntry(
          index: 3,
          child: NbCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Nominees (${detail.nominees.length})',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 8),
              if (detail.nominees.isEmpty)
                const Text('No nominees recorded.')
              else
                ...detail.nominees.map(
                  (n) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '${n.fullName} (${NbFormatters.humanizeEnum(n.relation)})',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              if (n.appointeeName.isNotEmpty)
                                Text(
                                  'Appointee: ${n.appointeeName} (${n.appointeeRelation})',
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                            ],
                          ),
                        ),
                        NbChip(
                          status: 'ACTIVE',
                          labelOverride: '${n.sharePercent.toStringAsFixed(0)}%',
                          colorOverride: NbColors.paper,
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ),
        ),
      ],
    );
  }
}

class _LifecycleRow extends StatelessWidget {
  final String label;
  final bool done;
  final bool rejected;

  const _LifecycleRow({
    required this.label,
    required this.done,
    this.rejected = false,
  });

  @override
  Widget build(BuildContext context) {
    final color = rejected
        ? NbColors.coral
        : (done ? NbColors.mint : NbColors.paper);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Container(
            width: 22,
            height: 22,
            decoration: BoxDecoration(
              color: color,
              shape: BoxShape.circle,
              border: Border.all(color: NbColors.ink, width: 2.5),
            ),
            child: done
                ? const Icon(Icons.check, size: 13, color: NbColors.ink)
                : (rejected
                    ? const Icon(Icons.close, size: 13, color: NbColors.ink)
                    : null),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              label,
              style: TextStyle(
                fontWeight: (done || rejected)
                    ? FontWeight.w800
                    : FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
