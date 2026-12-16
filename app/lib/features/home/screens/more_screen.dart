import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../../auth/providers/auth_provider.dart';

class MoreScreen extends ConsumerWidget {
  const MoreScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authProvider).user;
    final isAgent = user?.isAgent == true;

    return SingleChildScrollView(
      child: NbResponsiveContainer(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            NbCard(
              color: NbColors.marigold,
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          user?.fullName ?? 'Account',
                          style: Theme.of(context).textTheme.headlineMedium,
                        ),
                        Text(user?.email ?? ''),
                      ],
                    ),
                  ),
                  NbChip(
                    status: 'ACTIVE',
                    labelOverride: user?.displayRole ?? 'User',
                    colorOverride: NbColors.surface,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            NbButton(
              label: 'All policies',
              icon: LucideIcons.shield,
              variant: NbButtonVariant.secondary,
              onPressed: () => context.push('/policies'),
            ),
            if (isAgent) ...[
              const SizedBox(height: 10),
              NbButton(
                label: 'New proposal wizard',
                icon: LucideIcons.filePlus,
                variant: NbButtonVariant.primary,
                onPressed: () => context.push('/proposals/new'),
              ),
              const SizedBox(height: 10),
              NbButton(
                label: 'Record payment',
                icon: LucideIcons.indianRupee,
                variant: NbButtonVariant.mint,
                onPressed: () => context.push('/receipts/new'),
              ),
              const SizedBox(height: 10),
              NbButton(
                label: 'Receipts (FR-12/13)',
                icon: LucideIcons.receiptText,
                variant: NbButtonVariant.secondary,
                onPressed: () => context.push('/receipts'),
              ),
              const SizedBox(height: 10),
              NbButton(
                label: 'Death claims (FR-20)',
                icon: LucideIcons.fileWarning,
                variant: NbButtonVariant.secondary,
                onPressed: () => context.push('/claims'),
              ),
              const SizedBox(height: 10),
              NbButton(
                label: 'Agent reports (FR-26)',
                icon: LucideIcons.barChart3,
                variant: NbButtonVariant.secondary,
                onPressed: () => context.push('/reports'),
              ),
            ],
            const SizedBox(height: 10),
            NbButton(
              label: 'Change password',
              icon: LucideIcons.keyRound,
              variant: NbButtonVariant.secondary,
              onPressed: () => context.push('/change-password'),
            ),
            const SizedBox(height: 18),
            NbButton(
              label: 'Sign out',
              icon: LucideIcons.logOut,
              variant: NbButtonVariant.danger,
              onPressed: () => ref.read(authProvider.notifier).logout(),
            ),
          ],
        ),
      ),
    );
  }
}
