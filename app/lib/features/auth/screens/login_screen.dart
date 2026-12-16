import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/config/app_config.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../providers/auth_provider.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  bool _obscure = true;
  bool _submitting = false;
  String? _errorMessage;
  Map<String, String> _fieldErrors = const {};

  @override
  void dispose() {
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _submitting = true;
      _errorMessage = null;
      _fieldErrors = const {};
    });

    try {
      await ref.read(authProvider.notifier).login(
            email: _emailCtrl.text,
            password: _passwordCtrl.text,
          );
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _errorMessage = e.message;
        _fieldErrors = e.fields;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _errorMessage = 'Could not sign in right now. Please try again.';
        _fieldErrors = const {};
      });
    } finally {
      if (mounted) {
        setState(() => _submitting = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final notice = ref.watch(authProvider).sessionNotice;

    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(NbSpacing.md),
          child: NbResponsiveContainer(
            padding: EdgeInsets.zero,
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 480),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const SizedBox(height: 12),
                    NbAnimateEntry(
                      index: 0,
                      child: NbCard(
                        color: NbColors.marigold,
                        child: Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: NbColors.cobalt,
                                borderRadius: NbRadii.controlRadius,
                                border: Border.all(
                                  color: NbColors.ink,
                                  width: NbSpacing.borderWidth,
                                ),
                              ),
                              child: const Icon(
                                LucideIcons.shieldCheck,
                                color: NbColors.surface,
                                size: 28,
                              ),
                            ),
                            const SizedBox(width: 14),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'Life Insurance',
                                    style: Theme.of(context)
                                        .textTheme
                                        .headlineMedium,
                                  ),
                                  Text(
                                    'Customer & Agent Mobile Portal',
                                    style: Theme.of(context).textTheme.bodySmall
                                        ?.copyWith(color: NbColors.ink),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 18),
                    if (notice != null && notice.isNotEmpty) ...[
                      NbCard(
                        color: NbColors.lilac,
                        padding: const EdgeInsets.all(12),
                        child: Row(
                          children: [
                            const Icon(LucideIcons.info, size: 18),
                            const SizedBox(width: 8),
                            Expanded(child: Text(notice)),
                          ],
                        ),
                      ),
                      const SizedBox(height: 14),
                    ],
                    if (_errorMessage != null) ...[
                      NbCard(
                        color: NbColors.coral.withValues(alpha: 0.2),
                        padding: const EdgeInsets.all(12),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Icon(LucideIcons.triangleAlert, size: 18),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _errorMessage!,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 14),
                    ],
                    NbAnimateEntry(
                      index: 1,
                      child: NbCard(
                        child: Form(
                          key: _formKey,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Text(
                                'Sign in',
                                style: Theme.of(context).textTheme.headlineLarge,
                              ),
                              const SizedBox(height: 4),
                              Text(
                                'Staff roles sign in on the web portal.',
                                style: Theme.of(context).textTheme.bodySmall,
                              ),
                              const SizedBox(height: 16),
                              NbTextField(
                                label: 'Email address',
                                hint: 'you@example.com',
                                controller: _emailCtrl,
                                keyboardType: TextInputType.emailAddress,
                                textInputAction: TextInputAction.next,
                                errorText: _fieldErrors['email'],
                                prefixIcon: const Icon(LucideIcons.mail, size: 18),
                                validator: (v) {
                                  final val = v?.trim() ?? '';
                                  if (val.isEmpty) return 'Enter your email';
                                  if (!val.contains('@')) {
                                    return 'Enter a valid email address';
                                  }
                                  return null;
                                },
                              ),
                              const SizedBox(height: 14),
                              NbTextField(
                                label: 'Password',
                                hint: '••••••••',
                                controller: _passwordCtrl,
                                obscureText: _obscure,
                                textInputAction: TextInputAction.done,
                                onSubmitted: (_) {
                                  if (!_submitting) _submit();
                                },
                                errorText: _fieldErrors['password'],
                                prefixIcon: const Icon(LucideIcons.lock, size: 18),
                                suffixIcon: IconButton(
                                  onPressed: () =>
                                      setState(() => _obscure = !_obscure),
                                  tooltip: _obscure
                                      ? 'Show password'
                                      : 'Hide password',
                                  icon: Icon(
                                    _obscure
                                        ? LucideIcons.eye
                                        : LucideIcons.eyeOff,
                                    size: 18,
                                    color: NbColors.ink,
                                  ),
                                ),
                                validator: (v) => (v == null || v.isEmpty)
                                    ? 'Enter your password'
                                    : null,
                              ),
                              const SizedBox(height: 18),
                              NbButton(
                                label: 'Sign in',
                                icon: LucideIcons.logIn,
                                loading: _submitting,
                                onPressed: _submit,
                              ),
                              const SizedBox(height: 12),
                              NbButton(
                                label: 'Request access',
                                icon: LucideIcons.userPlus,
                                variant: NbButtonVariant.secondary,
                                onPressed: () => context.push('/register'),
                              ),
                              const SizedBox(height: 10),
                              NbButton(
                                label: 'Get a quick quote',
                                icon: LucideIcons.calculator,
                                variant: NbButtonVariant.accent,
                                onPressed: () => context.push('/public-quote'),
                              ),
                              const SizedBox(height: 10),
                              NbButton(
                                label: 'Explore LifeGuard landing',
                                icon: LucideIcons.sparkles,
                                variant: NbButtonVariant.secondary,
                                onPressed: () => context.go('/landing'),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      'API: ${AppConfig.apiBaseUrl}',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodySmall,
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
