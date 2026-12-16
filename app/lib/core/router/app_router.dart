import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../features/auth/providers/auth_provider.dart';
import '../../features/auth/screens/change_password_screen.dart';
import '../../features/auth/screens/login_screen.dart';
import '../../features/auth/screens/onboarding_screen.dart';
import '../../features/auth/screens/register_screen.dart';
import '../../features/auth/screens/splash_screen.dart';
import '../../features/claims/screens/claims_list_screen.dart';
import '../../features/claims/screens/register_claim_screen.dart';
import '../../features/home/screens/agent_home_screen.dart';
import '../../features/home/screens/customer_home_screen.dart';
import '../../features/home/screens/more_screen.dart';
import '../../features/home/screens/portal_shell.dart';
import '../../features/landing/screens/landing_screen.dart';
import '../../features/payments/screens/due_list_screen.dart';
import '../../features/payments/screens/record_payment_screen.dart';
import '../../features/policies/screens/loan_screen.dart';
import '../../features/policies/screens/maturity_screen.dart';
import '../../features/policies/screens/policies_list_screen.dart';
import '../../features/policies/screens/policy_detail_screen.dart';
import '../../features/policies/screens/policy_receipts_screen.dart';
import '../../features/policies/screens/policy_schedule_screen.dart';
import '../../features/policies/screens/revival_screen.dart';
import '../../features/policies/screens/surrender_screen.dart';
import '../../features/policies/screens/timeline_screen.dart';
import '../../features/proposals/screens/customers_proposals_screen.dart';
import '../../features/proposals/screens/new_proposal_wizard_screen.dart';
import '../../features/proposals/screens/proposal_detail_screen.dart';
import '../../features/quote/screens/quote_screen.dart';
import '../../features/reports/screens/agent_reports_screen.dart';

CustomTransitionPage<void> _nbPage(GoRouterState state, Widget child) {
  return CustomTransitionPage<void>(
    key: state.pageKey,
    transitionDuration: const Duration(milliseconds: 220),
    reverseTransitionDuration: const Duration(milliseconds: 180),
    child: child,
    transitionsBuilder: (context, animation, secondaryAnimation, child) {
      if (MediaQuery.disableAnimationsOf(context)) return child;
      final curved = CurvedAnimation(
        parent: animation,
        curve: Curves.easeOutCubic,
        reverseCurve: Curves.easeInCubic,
      );
      final slide = Tween<Offset>(
        begin: const Offset(0, 0.03),
        end: Offset.zero,
      ).animate(curved);
      return FadeTransition(
        opacity: curved,
        child: SlideTransition(position: slide, child: child),
      );
    },
  );
}

final appRouterProvider = Provider<GoRouter>((ref) {
  final bridge = ref.watch(authRouterBridgeProvider);

  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: bridge,
    redirect: (BuildContext context, GoRouterState state) {
      final auth = ref.read(authProvider);
      final loc = state.uri.path;

      if (!auth.initialized) {
        return loc == '/splash' ? null : '/splash';
      }

      const publicPaths = {
        '/landing',
        '/onboarding',
        '/login',
        '/register',
        '/public-quote',
      };

      if (!auth.isAuthenticated) {
        if (publicPaths.contains(loc)) return null;
        return '/landing';
      }

      final isAgent = auth.user!.isAgent;
      final home = isAgent ? '/agent' : '/customer';

      if (loc == '/splash' ||
          loc == '/landing' ||
          loc == '/onboarding' ||
          loc == '/login' ||
          loc == '/register') {
        return home;
      }

      // Role isolation on shell & agent-only routes
      if (isAgent && loc.startsWith('/customer')) return '/agent';
      if (!isAgent &&
          (loc.startsWith('/agent') ||
              loc.startsWith('/proposals') ||
              loc.startsWith('/receipts') ||
              loc.startsWith('/claims') ||
              loc.startsWith('/reports'))) {
        return '/customer';
      }

      return null;
    },
    routes: [
      GoRoute(
        path: '/splash',
        pageBuilder: (_, state) => _nbPage(state, const SplashScreen()),
      ),
      GoRoute(
        path: '/landing',
        pageBuilder: (_, state) => _nbPage(state, const LandingScreen()),
      ),
      GoRoute(
        path: '/onboarding',
        pageBuilder: (_, state) => _nbPage(state, const OnboardingScreen()),
      ),
      GoRoute(
        path: '/login',
        pageBuilder: (_, state) => _nbPage(state, const LoginScreen()),
      ),
      GoRoute(
        path: '/register',
        pageBuilder: (_, state) => _nbPage(state, const RegisterScreen()),
      ),
      GoRoute(
        path: '/public-quote',
        pageBuilder: (_, state) =>
            _nbPage(state, const QuoteScreen(isPublic: true)),
      ),
      GoRoute(
        path: '/change-password',
        pageBuilder: (_, state) =>
            _nbPage(state, const ChangePasswordScreen()),
      ),

      // Customer bottom navigation shell: Home, Policies, Payments, Quote, More
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => PortalShell(
          navigationShell: shell,
          isAgent: false,
        ),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/customer',
                builder: (_, _) => const CustomerHomeScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/customer/policies',
                builder: (_, _) => const PoliciesListScreen(embedded: true),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/customer/payments',
                builder: (_, _) => const DueListScreen(
                  embedded: true,
                  showReceiptsSegment: true,
                ),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/customer/quote',
                builder: (_, _) => const QuoteScreen(embedded: true),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/customer/more',
                builder: (_, _) => const MoreScreen(),
              ),
            ],
          ),
        ],
      ),

      // Agent bottom navigation shell: Home, Customers, Dues, Quote, More
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => PortalShell(
          navigationShell: shell,
          isAgent: true,
        ),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/agent',
                builder: (_, _) => const AgentHomeScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/agent/customers',
                builder: (_, _) =>
                    const CustomersProposalsScreen(embedded: true),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/agent/dues',
                builder: (_, _) => const DueListScreen(
                  embedded: true,
                  showReceiptsSegment: true,
                ),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/agent/quote',
                builder: (_, _) => const QuoteScreen(embedded: true),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/agent/more',
                builder: (_, _) => const MoreScreen(),
              ),
            ],
          ),
        ],
      ),

      // Shared policy detail & lifecycle screens
      GoRoute(
        path: '/policies',
        pageBuilder: (_, state) => _nbPage(state, const PoliciesListScreen()),
      ),
      GoRoute(
        path: '/policies/:id',
        pageBuilder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return _nbPage(state, PolicyDetailScreen(policyId: id));
        },
      ),
      GoRoute(
        path: '/policies/:id/schedule',
        pageBuilder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return _nbPage(state, PolicyScheduleScreen(policyId: id));
        },
      ),
      GoRoute(
        path: '/policies/:id/receipts',
        pageBuilder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return _nbPage(state, PolicyReceiptsScreen(policyId: id));
        },
      ),
      GoRoute(
        path: '/policies/:id/revival',
        pageBuilder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return _nbPage(state, RevivalScreen(policyId: id));
        },
      ),
      GoRoute(
        path: '/policies/:id/timeline',
        pageBuilder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return _nbPage(state, TimelineScreen(policyId: id));
        },
      ),
      GoRoute(
        path: '/policies/:id/maturity',
        pageBuilder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return _nbPage(state, MaturityScreen(policyId: id));
        },
      ),
      GoRoute(
        path: '/policies/:id/surrender',
        pageBuilder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return _nbPage(state, SurrenderScreen(policyId: id));
        },
      ),
      GoRoute(
        path: '/policies/:id/loan',
        pageBuilder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return _nbPage(state, LoanScreen(policyId: id));
        },
      ),

      // Agent-only workflow screens
      GoRoute(
        path: '/proposals/new',
        pageBuilder: (_, state) => _nbPage(
          state,
          NewProposalWizardScreen(
            initialQuoteData: state.extra is Map<String, dynamic>
                ? state.extra as Map<String, dynamic>
                : null,
          ),
        ),
      ),
      GoRoute(
        path: '/proposals/:id',
        pageBuilder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return _nbPage(state, ProposalDetailScreen(proposalId: id));
        },
      ),
      GoRoute(
        path: '/receipts',
        pageBuilder: (_, state) => _nbPage(
          state,
          const DueListScreen(
            showReceiptsSegment: true,
            initialSegment: 1,
          ),
        ),
      ),
      GoRoute(
        path: '/receipts/new',
        pageBuilder: (_, state) {
          final id = int.tryParse(state.uri.queryParameters['policyId'] ?? '');
          return _nbPage(state, RecordPaymentScreen(initialPolicyId: id));
        },
      ),
      GoRoute(
        path: '/claims',
        pageBuilder: (_, state) => _nbPage(state, const ClaimsListScreen()),
      ),
      GoRoute(
        path: '/claims/new',
        pageBuilder: (_, state) {
          final id = int.tryParse(state.uri.queryParameters['policyId'] ?? '');
          return _nbPage(state, RegisterClaimScreen(initialPolicyId: id));
        },
      ),
      GoRoute(
        path: '/reports',
        pageBuilder: (_, state) => _nbPage(state, const AgentReportsScreen()),
      ),
    ],
  );
});
