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
        builder: (_, _) => const SplashScreen(),
      ),
      GoRoute(
        path: '/landing',
        builder: (_, _) => const LandingScreen(),
      ),
      GoRoute(
        path: '/onboarding',
        builder: (_, _) => const OnboardingScreen(),
      ),
      GoRoute(
        path: '/login',
        builder: (_, _) => const LoginScreen(),
      ),
      GoRoute(
        path: '/register',
        builder: (_, _) => const RegisterScreen(),
      ),
      GoRoute(
        path: '/public-quote',
        builder: (_, _) => const QuoteScreen(isPublic: true),
      ),
      GoRoute(
        path: '/change-password',
        builder: (_, _) => const ChangePasswordScreen(),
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
                builder: (_, _) => const DueListScreen(embedded: true),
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
        builder: (_, _) => const PoliciesListScreen(),
      ),
      GoRoute(
        path: '/policies/:id',
        builder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return PolicyDetailScreen(policyId: id);
        },
      ),
      GoRoute(
        path: '/policies/:id/schedule',
        builder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return PolicyScheduleScreen(policyId: id);
        },
      ),
      GoRoute(
        path: '/policies/:id/receipts',
        builder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return PolicyReceiptsScreen(policyId: id);
        },
      ),
      GoRoute(
        path: '/policies/:id/revival',
        builder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return RevivalScreen(policyId: id);
        },
      ),
      GoRoute(
        path: '/policies/:id/timeline',
        builder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return TimelineScreen(policyId: id);
        },
      ),
      GoRoute(
        path: '/policies/:id/maturity',
        builder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return MaturityScreen(policyId: id);
        },
      ),
      GoRoute(
        path: '/policies/:id/surrender',
        builder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return SurrenderScreen(policyId: id);
        },
      ),
      GoRoute(
        path: '/policies/:id/loan',
        builder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return LoanScreen(policyId: id);
        },
      ),

      // Agent-only workflow screens
      GoRoute(
        path: '/proposals/new',
        builder: (_, state) => NewProposalWizardScreen(
          initialQuoteData: state.extra is Map<String, dynamic>
              ? state.extra as Map<String, dynamic>
              : null,
        ),
      ),
      GoRoute(
        path: '/proposals/:id',
        builder: (_, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
          return ProposalDetailScreen(proposalId: id);
        },
      ),
      GoRoute(
        path: '/receipts/new',
        builder: (_, state) {
          final id = int.tryParse(state.uri.queryParameters['policyId'] ?? '');
          return RecordPaymentScreen(initialPolicyId: id);
        },
      ),
      GoRoute(
        path: '/claims',
        builder: (_, _) => const ClaimsListScreen(),
      ),
      GoRoute(
        path: '/claims/new',
        builder: (_, state) {
          final id = int.tryParse(state.uri.queryParameters['policyId'] ?? '');
          return RegisterClaimScreen(initialPolicyId: id);
        },
      ),
      GoRoute(
        path: '/reports',
        builder: (_, _) => const AgentReportsScreen(),
      ),
    ],
  );
});
