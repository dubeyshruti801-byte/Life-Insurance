import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../../auth/providers/auth_provider.dart';

class PortalShell extends ConsumerWidget {
  final StatefulNavigationShell navigationShell;
  final bool isAgent;

  const PortalShell({
    super.key,
    required this.navigationShell,
    required this.isAgent,
  });

  static const customerDestinations = [
    NbNavDestination(label: 'Home', icon: LucideIcons.house),
    NbNavDestination(label: 'Policies', icon: LucideIcons.shield),
    NbNavDestination(label: 'Payments', icon: LucideIcons.receiptText),
    NbNavDestination(label: 'Quote', icon: LucideIcons.calculator),
    NbNavDestination(label: 'More', icon: LucideIcons.layoutGrid),
  ];

  static const agentDestinations = [
    NbNavDestination(label: 'Home', icon: LucideIcons.house),
    NbNavDestination(label: 'Customers', icon: LucideIcons.users),
    NbNavDestination(label: 'Dues', icon: LucideIcons.calendarClock),
    NbNavDestination(label: 'Quote', icon: LucideIcons.calculator),
    NbNavDestination(label: 'More', icon: LucideIcons.layoutGrid),
  ];

  String _titleForIndex(int index) {
    final items = isAgent ? agentDestinations : customerDestinations;
    if (index >= 0 && index < items.length) return items[index].label;
    return 'Life Insurance';
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authProvider).user;
    final destinations = isAgent ? agentDestinations : customerDestinations;

    return Scaffold(
      appBar: AppBar(
        title: Text(_titleForIndex(navigationShell.currentIndex)),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: NbChip(
              status: 'ACTIVE',
              labelOverride: user?.displayRole ?? (isAgent ? 'Agent' : 'Customer'),
              colorOverride: NbColors.marigold,
            ),
          ),
        ],
      ),
      drawer: NbDrawer(
        fullName: user?.fullName ?? 'User',
        email: user?.email ?? '',
        role: user?.displayRole ?? (isAgent ? 'Agent' : 'Customer'),
        onChangePassword: () => context.push('/change-password'),
        onLogout: () => ref.read(authProvider.notifier).logout(),
      ),
      body: navigationShell,
      bottomNavigationBar: NbBottomNav(
        currentIndex: navigationShell.currentIndex,
        destinations: destinations,
        onTap: (index) {
          navigationShell.goBranch(
            index,
            initialLocation: index == navigationShell.currentIndex,
          );
        },
      ),
    );
  }
}
