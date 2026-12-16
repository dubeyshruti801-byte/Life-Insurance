import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_theme.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../../policies/data/policy_models.dart';
import '../../policies/data/policy_repository.dart';
import '../data/claim_models.dart';
import '../data/claim_repository.dart';

class RegisterClaimScreen extends ConsumerStatefulWidget {
  final int? initialPolicyId;

  const RegisterClaimScreen({super.key, this.initialPolicyId});

  @override
  ConsumerState<RegisterClaimScreen> createState() =>
      _RegisterClaimScreenState();
}

class _RegisterClaimScreenState extends ConsumerState<RegisterClaimScreen> {
  final _formKey = GlobalKey<FormState>();
  final _causeCtrl = TextEditingController();

  List<PolicySummary> _policies = const [];
  List<String> _documents = const [];
  int? _policyId;
  String _dateOfDeath = NbFormatters.isoDate(DateTime.now());
  String _causeCategory = 'NATURAL';

  bool _loading = true;
  bool _submitting = false;
  ApiException? _error;
  String? _submitError;
  Map<String, String> _fields = const {};
  DeathClaimItem? _created;

  @override
  void initState() {
    super.initState();
    _policyId = widget.initialPolicyId;
    _init();
  }

  @override
  void dispose() {
    _causeCtrl.dispose();
    super.dispose();
  }

  Future<void> _init() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final polRes = await ref.read(policyRepositoryProvider).listPolicies(limit: 50);
      final docs = await ref
          .read(claimRepositoryProvider)
          .getRequiredDocuments(causeCategory: _causeCategory);
      if (!mounted) return;
      setState(() {
        _policies = polRes.items;
        if (_policyId == null && _policies.isNotEmpty) {
          _policyId = _policies.first.id;
        }
        _documents = docs;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = ApiException.fromError(
          e,
          fallback: 'Could not load policy claim form. Please try again.',
        );
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _refreshDocs(String category) async {
    try {
      final docs = await ref
          .read(claimRepositoryProvider)
          .getRequiredDocuments(causeCategory: category);
      if (mounted) setState(() => _documents = docs);
    } catch (_) {}
  }

  Future<void> _submit(int policyId) async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _submitting = true;
      _submitError = null;
      _fields = const {};
    });

    try {
      final res = await ref.read(claimRepositoryProvider).registerClaim(
            policyId: policyId,
            dateOfDeath: _dateOfDeath,
            causeCategory: _causeCategory,
            causeOfDeath: _causeCtrl.text,
          );
      if (!mounted) return;
      setState(() => _created = res);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _submitError = e.message;
        _fields = e.fields;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _submitError = 'Could not register claim. Please try again.';
        _fields = const {};
      });
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Register death claim (FR-20)')),
      body: SafeArea(
        child: SingleChildScrollView(
          child: NbResponsiveContainer(
            child: _loading
                ? const NbSkeleton(count: 3)
                : (_error != null
                    ? NbErrorState(
                        message: _error!.message,
                        isOffline: _error!.isOffline,
                        onRetry: _init,
                      )
                    : _policies.isEmpty
                        ? const NbEmpty(
                            title: 'No policies available',
                            message: 'No customer policies available for claim registration.',
                          )
                        : _created != null
                            ? _buildSuccess(context, _created!)
                            : _buildForm(context)),
          ),
        ),
      ),
    );
  }

  Widget _buildSuccess(BuildContext context, DeathClaimItem claim) {
    return NbAnimateEntry(
      index: 0,
      child: NbCard(
        color: NbColors.mint,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Icon(LucideIcons.circleCheck, size: 40),
            const SizedBox(height: 10),
            Text(
              'Claim registered',
              style: Theme.of(context).textTheme.headlineLarge,
            ),
            const SizedBox(height: 6),
            Text(claim.claimNumber, style: nbHeroNumberStyle(fontSize: 26)),
            const SizedBox(height: 8),
            Text(
              'Required documents (${claim.requiredDocuments.isNotEmpty ? claim.requiredDocuments.length : _documents.length}):',
              style: const TextStyle(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 6),
            for (final doc in (claim.requiredDocuments.isNotEmpty
                ? claim.requiredDocuments
                : _documents))
              Text('• $doc'),
            const SizedBox(height: 16),
            NbButton(
              label: 'Back to claims',
              onPressed: () {
                if (context.canPop()) {
                  context.pop(true);
                } else {
                  context.go('/claims');
                }
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildForm(BuildContext context) {
    final activePolicy = _policies.firstWhere(
      (p) => p.id == _policyId,
      orElse: () => _policies.first,
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        NbCard(
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (_submitError != null) ...[
                  NbErrorState(message: _submitError!),
                  const SizedBox(height: 14),
                ],
                NbSelect<int>(
                  label: 'Policy',
                  value: activePolicy.id,
                  errorText: _fields['policyId'],
                  options: _policies
                      .map(
                        (p) => NbSelectOption<int>(
                          value: p.id,
                          label:
                              '${p.policyNumber} · ${p.proposer?.fullName ?? p.plan.name}',
                        ),
                      )
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => _policyId = v);
                  },
                ),
                const SizedBox(height: 12),
                NbDateField(
                  label: 'Date of death',
                  valueIso: _dateOfDeath,
                  firstDate: DateTime(1990, 1, 1),
                  lastDate: DateTime.now(),
                  errorText: _fields['dateOfDeath'],
                  onSelected: (v) => setState(() => _dateOfDeath = v),
                ),
                const SizedBox(height: 12),
                NbSelect<String>(
                  label: 'Cause category',
                  value: _causeCategory,
                  errorText: _fields['causeCategory'],
                  options: const [
                    NbSelectOption(value: 'NATURAL', label: 'Natural'),
                    NbSelectOption(value: 'ILLNESS', label: 'Illness'),
                    NbSelectOption(value: 'ACCIDENT', label: 'Accident'),
                    NbSelectOption(value: 'SUICIDE', label: 'Suicide'),
                    NbSelectOption(value: 'OTHER', label: 'Other'),
                  ],
                  onChanged: (v) {
                    if (v != null) {
                      setState(() => _causeCategory = v);
                      _refreshDocs(v);
                    }
                  },
                ),
                const SizedBox(height: 12),
                NbTextField(
                  label: 'Cause of death details',
                  controller: _causeCtrl,
                  maxLines: 2,
                  errorText: _fields['causeOfDeath'],
                  validator: (v) => (v == null || v.trim().isEmpty)
                      ? 'Enter cause of death'
                      : null,
                ),
                const SizedBox(height: 18),
                NbButton(
                  label: 'Register claim',
                  icon: LucideIcons.fileWarning,
                  variant: NbButtonVariant.danger,
                  loading: _submitting,
                  onPressed: () => _submit(activePolicy.id),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        if (_documents.isNotEmpty)
          NbCard(
            color: NbColors.paper,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Required documents checklist',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 8),
                ..._documents.map(
                  (d) => Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: Row(
                      children: [
                        const Icon(LucideIcons.fileCheck, size: 16),
                        const SizedBox(width: 8),
                        Expanded(child: Text(d)),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}
