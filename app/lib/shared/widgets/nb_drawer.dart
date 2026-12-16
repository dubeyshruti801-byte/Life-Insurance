import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/theme/nb_tokens.dart';
import 'nb_button.dart';
import 'nb_card.dart';
import 'nb_chip.dart';

/// Neubrutalist app drawer showing signed-in user profile, role badge,
/// Change Password action, and Logout action.
class NbDrawer extends StatelessWidget {
  final String fullName;
  final String email;
  final String role;
  final VoidCallback onChangePassword;
  final VoidCallback onLogout;

  const NbDrawer({
    super.key,
    required this.fullName,
    required this.email,
    required this.role,
    required this.onChangePassword,
    required this.onLogout,
  });

  @override
  Widget build(BuildContext context) {
    return Drawer(
      backgroundColor: NbColors.paper,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.only(
          topRight: Radius.circular(NbRadii.card),
          bottomRight: Radius.circular(NbRadii.card),
        ),
        side: BorderSide(color: NbColors.ink, width: NbSpacing.borderWidth),
      ),
      child: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(NbSpacing.md),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              NbCard(
                color: NbColors.marigold,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(
                            color: NbColors.surface,
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: NbColors.ink,
                              width: NbSpacing.borderWidth,
                            ),
                          ),
                          child: const Icon(
                            LucideIcons.user,
                            color: NbColors.ink,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                fullName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: Theme.of(context).textTheme.titleMedium,
                              ),
                              Text(
                                email,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: Theme.of(context)
                                    .textTheme
                                    .bodySmall
                                    ?.copyWith(color: NbColors.ink),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    NbChip(
                      status: 'ACTIVE',
                      labelOverride: role,
                      colorOverride: NbColors.surface,
                      icon: LucideIcons.shieldCheck,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              NbButton(
                label: 'Change password',
                icon: LucideIcons.keyRound,
                variant: NbButtonVariant.secondary,
                onPressed: () {
                  Navigator.of(context).pop();
                  onChangePassword();
                },
              ),
              const Spacer(),
              NbButton(
                label: 'Sign out',
                icon: LucideIcons.logOut,
                variant: NbButtonVariant.danger,
                onPressed: () {
                  Navigator.of(context).pop();
                  onLogout();
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
