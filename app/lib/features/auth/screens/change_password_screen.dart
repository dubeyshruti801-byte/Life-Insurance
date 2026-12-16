import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/network/api_exception.dart';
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
      context.pop();
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _fields = e.fields;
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
            child: NbCard(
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
                      obscureText: true,
                      errorText: _fields['currentPassword'] ?? _fields['current'],
                      validator: (v) => (v == null || v.isEmpty)
                          ? 'Enter your current password'
                          : null,
                    ),
                    const SizedBox(height: 12),
                    NbTextField(
                      label: 'New password',
                      helperText: 'At least 8 characters with a letter and number',
                      controller: _newCtrl,
                      obscureText: true,
                      errorText: _fields['newPassword'] ?? _fields['new'],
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
                      obscureText: true,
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
          ),
        ),
      ),
    );
  }
}
