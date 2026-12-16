import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../providers/auth_provider.dart';

class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key});

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _mobileCtrl = TextEditingController();
  final _messageCtrl = TextEditingController();
  String _requestedRole = 'CUSTOMER';
  bool _submitting = false;
  bool _submitted = false;
  String? _error;
  Map<String, String> _fields = const {};

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _mobileCtrl.dispose();
    _messageCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _submitting = true;
      _error = null;
      _fields = const {};
    });

    try {
      await ref.read(authRepositoryProvider).submitAccessRequest(
            fullName: _nameCtrl.text.trim(),
            email: _emailCtrl.text.trim(),
            mobile: _mobileCtrl.text.trim(),
            requestedRole: _requestedRole,
            message: _messageCtrl.text.trim(),
          );
      if (!mounted) return;
      setState(() => _submitted = true);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _fields = e.fields;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'Could not submit access request. Please try again.';
        _fields = const {};
      });
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Request access')),
      body: SafeArea(
        child: SingleChildScrollView(
          child: NbResponsiveContainer(
            child: NbAnimatedSwitch(
              child: _submitted
                  ? NbAnimateEntry(
                      key: const ValueKey('submitted'),
                      child: NbCard(
                        color: NbColors.mint,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            const Icon(LucideIcons.circleCheck, size: 40),
                            const SizedBox(height: 12),
                            Text(
                              'Access request sent',
                              style: Theme.of(context).textTheme.headlineMedium,
                            ),
                            const SizedBox(height: 8),
                            const Text(
                              'An Admin reviews every request before creating an account. Once approved, you will receive temporary sign-in details.',
                            ),
                            const SizedBox(height: 16),
                            NbButton(
                              label: 'Back to sign in',
                              onPressed: () => context.go('/login'),
                            ),
                          ],
                        ),
                      ),
                    )
                  : NbAnimateEntry(
                      key: const ValueKey('form'),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          NbCard(
                            color: NbColors.lilac,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Request portal access',
                                  style: Theme.of(context).textTheme.headlineMedium,
                                ),
                                const SizedBox(height: 4),
                                const Text(
                                  'Accounts are provisioned by Admin after verification (G1).',
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 14),
                          NbCard(
                            child: Form(
                              key: _formKey,
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  if (_error != null) ...[
                                    NbErrorState(message: _error!),
                                    const SizedBox(height: 14),
                                  ],
                                  NbTextField(
                                    label: 'Full name',
                                    controller: _nameCtrl,
                                    errorText: _fields['fullName'],
                                    validator: (v) =>
                                        (v == null || v.trim().isEmpty)
                                            ? 'Enter your full name'
                                            : null,
                                  ),
                                  const SizedBox(height: 12),
                                  NbTextField(
                                    label: 'Email address',
                                    controller: _emailCtrl,
                                    keyboardType: TextInputType.emailAddress,
                                    errorText: _fields['email'],
                                    validator: (v) {
                                      final s = v?.trim() ?? '';
                                      if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
                                          .hasMatch(s)) {
                                        return 'Enter a valid email address';
                                      }
                                      return null;
                                    },
                                  ),
                                  const SizedBox(height: 12),
                                  NbTextField(
                                    label: 'Mobile number (10 digits)',
                                    controller: _mobileCtrl,
                                    keyboardType: TextInputType.phone,
                                    inputFormatters: [
                                      FilteringTextInputFormatter.digitsOnly,
                                      LengthLimitingTextInputFormatter(10),
                                    ],
                                    errorText: _fields['mobile'],
                                    validator: (v) {
                                      final s = v?.trim() ?? '';
                                      if (s.length != 10) {
                                        return 'Enter a 10-digit mobile number';
                                      }
                                      return null;
                                    },
                                  ),
                                  const SizedBox(height: 12),
                                  NbSelect<String>(
                                    label: 'Requested role',
                                    value: _requestedRole,
                                    errorText: _fields['requestedRole'],
                                    options: const [
                                      NbSelectOption(
                                        value: 'CUSTOMER',
                                        label: 'Customer',
                                      ),
                                      NbSelectOption(
                                        value: 'AGENT',
                                        label: 'Agent',
                                      ),
                                    ],
                                    onChanged: (v) {
                                      if (v != null) {
                                        setState(() => _requestedRole = v);
                                      }
                                    },
                                  ),
                                  const SizedBox(height: 12),
                                  NbTextField(
                                    label: 'Message (optional)',
                                    controller: _messageCtrl,
                                    maxLines: 3,
                                    hint: 'Policy number or branch reference',
                                    errorText: _fields['message'],
                                  ),
                                  const SizedBox(height: 18),
                                  NbButton(
                                    label: 'Submit access request',
                                    icon: LucideIcons.send,
                                    loading: _submitting,
                                    onPressed: _submit,
                                  ),
                                  const SizedBox(height: 10),
                                  NbButton(
                                    label: 'Back to sign in',
                                    variant: NbButtonVariant.secondary,
                                    onPressed: () => context.go('/login'),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
            ),
          ),
        ),
      ),
    );
  }
}
