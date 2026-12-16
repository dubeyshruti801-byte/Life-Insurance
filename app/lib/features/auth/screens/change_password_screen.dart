import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../providers/auth_provider.dart';

class ChangePasswordScreen extends ConsumerStatefulWidget {
  const ChangePasswordScreen({super.key});

  @override
  ConsumerState<ChangePasswordScreen> createState() =>
      _ChangePasswordScreenState();
}

class _ChangePasswordScreenState extends ConsumerState<ChangePasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  final _currentCtrl = TextEditingController();
  final _newCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();
  bool _submitting = false;
  bool _showCurrent = false;
  bool _showNew = false;
  bool _showConfirm = false;
  String? _error;
  Map<String, String> _fields = const {};

  @override
  void dispose() {
    _currentCtrl.dispose();
    _newCtrl.dispose();
    _confirmCtrl.dispose();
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
      await ref.read(authRepositoryProvider).changePassword(
            currentPassword: _currentCtrl.text,
            newPassword: _newCtrl.text,
          );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Password updated successfully')),
      );
      if (context.canPop()) {
        context.pop();
      } else {
        final user = ref.read(authProvider).user;
        context.go(user?.isAgent == true ? '/agent/more' : '/customer/more');
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _fields = e.fields;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'Could not update password right now. Please try again.';
        _fields = const {};
      });
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Change password')),
      body: SafeArea(
        child: SingleChildScrollView(
          child: NbResponsiveContainer(
            child: NbAnimateEntry(
              index: 0,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  NbCard(
                    color: NbColors.sky,
                    child: Row(
                      children: [
                        const Icon(LucideIcons.shieldAlert, size: 22),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'Choose a strong password (8+ characters with a letter and number).',
                            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                  fontWeight: FontWeight.w700,
                                ),
                          ),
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
                            label: 'Current password',
                            controller: _currentCtrl,
                            obscureText: !_showCurrent,
                            textInputAction: TextInputAction.next,
                            errorText:
                                _fields['currentPassword'] ?? _fields['current'],
                            suffixIcon: IconButton(
                              onPressed: () => setState(
                                () => _showCurrent = !_showCurrent,
                              ),
                              icon: Icon(
                                _showCurrent
                                    ? LucideIcons.eyeOff
                                    : LucideIcons.eye,
                                size: 18,
                              ),
                            ),
                            validator: (v) => (v == null || v.isEmpty)
                                ? 'Enter your current password'
                                : null,
                          ),
                          const SizedBox(height: 12),
                          NbTextField(
                            label: 'New password',
                            helperText:
                                'At least 8 characters with a letter and number',
                            controller: _newCtrl,
                            obscureText: !_showNew,
                            textInputAction: TextInputAction.next,
                            errorText: _fields['newPassword'] ?? _fields['new'],
                            suffixIcon: IconButton(
                              onPressed: () =>
                                  setState(() => _showNew = !_showNew),
                              icon: Icon(
                                _showNew ? LucideIcons.eyeOff : LucideIcons.eye,
                                size: 18,
                              ),
                            ),
                            validator: (v) {
                              final s = v ?? '';
                              if (s.length < 8) {
                                return 'Password must be at least 8 characters';
                              }
                              if (!RegExp(r'[A-Za-z]').hasMatch(s) ||
                                  !RegExp(r'[0-9]').hasMatch(s)) {
                                return 'Include at least one letter and one number';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 12),
                          NbTextField(
                            label: 'Confirm new password',
                            controller: _confirmCtrl,
                            obscureText: !_showConfirm,
                            textInputAction: TextInputAction.done,
                            onSubmitted: (_) {
                              if (!_submitting) _submit();
                            },
                            suffixIcon: IconButton(
                              onPressed: () => setState(
                                () => _showConfirm = !_showConfirm,
                              ),
                              icon: Icon(
                                _showConfirm
                                    ? LucideIcons.eyeOff
                                    : LucideIcons.eye,
                                size: 18,
                              ),
                            ),
                            validator: (v) => v != _newCtrl.text
                                ? 'Passwords do not match'
                                : null,
                          ),
                          const SizedBox(height: 18),
                          NbButton(
                            label: 'Update password',
                            icon: LucideIcons.keyRound,
                            loading: _submitting,
                            onPressed: _submit,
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
    );
  }
}
