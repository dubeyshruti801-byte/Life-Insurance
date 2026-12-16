import 'dart:convert';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:life_insurance_app/core/network/api_client.dart';
import 'package:life_insurance_app/core/network/api_providers.dart';
import 'package:life_insurance_app/core/network/token_storage.dart';
import 'package:life_insurance_app/core/router/app_router.dart';
import 'package:life_insurance_app/core/theme/nb_theme.dart';
import 'package:life_insurance_app/core/theme/nb_tokens.dart';
import 'package:life_insurance_app/features/auth/data/auth_models.dart';
import 'package:life_insurance_app/features/auth/providers/auth_provider.dart';
import 'package:life_insurance_app/features/auth/screens/change_password_screen.dart';
import 'package:life_insurance_app/features/auth/screens/login_screen.dart';
import 'package:life_insurance_app/features/auth/screens/onboarding_screen.dart';
import 'package:life_insurance_app/features/auth/screens/register_screen.dart';
import 'package:life_insurance_app/features/claims/screens/claims_list_screen.dart';
import 'package:life_insurance_app/features/claims/screens/register_claim_screen.dart';
import 'package:life_insurance_app/features/home/screens/agent_home_screen.dart';
import 'package:life_insurance_app/features/home/screens/customer_home_screen.dart';
import 'package:life_insurance_app/features/home/screens/more_screen.dart';
import 'package:life_insurance_app/features/landing/screens/landing_screen.dart';
import 'package:life_insurance_app/features/payments/screens/due_list_screen.dart';
import 'package:life_insurance_app/features/payments/screens/record_payment_screen.dart';
import 'package:life_insurance_app/features/policies/screens/loan_screen.dart';
import 'package:life_insurance_app/features/policies/screens/maturity_screen.dart';
import 'package:life_insurance_app/features/policies/screens/policies_list_screen.dart';
import 'package:life_insurance_app/features/policies/screens/policy_detail_screen.dart';
import 'package:life_insurance_app/features/policies/screens/policy_receipts_screen.dart';
import 'package:life_insurance_app/features/policies/screens/policy_schedule_screen.dart';
import 'package:life_insurance_app/features/policies/screens/revival_screen.dart';
import 'package:life_insurance_app/features/policies/screens/surrender_screen.dart';
import 'package:life_insurance_app/features/policies/screens/timeline_screen.dart';
import 'package:life_insurance_app/features/proposals/screens/customers_proposals_screen.dart';
import 'package:life_insurance_app/features/proposals/screens/new_proposal_wizard_screen.dart';
import 'package:life_insurance_app/features/proposals/screens/proposal_detail_screen.dart';
import 'package:life_insurance_app/features/quote/screens/quote_screen.dart';
import 'package:life_insurance_app/features/reports/screens/agent_reports_screen.dart';
import 'package:life_insurance_app/shared/widgets/nb_widgets.dart';

class _MemStorage extends TokenStorage {
  String? token = 'test-token';
  @override
  Future<String?> readToken() async => token;
  @override
  Future<void> saveToken(String t) async => token = t;
  @override
  Future<void> clearToken() async => token = null;
}

class _ApiTestAdapter implements HttpClientAdapter {
  final List<String> pathsCalled = [];
  bool simulateOffline = false;

  @override
  void close({bool force = false}) {}

  ResponseBody _json(dynamic data, [int status = 200]) {
    return ResponseBody.fromString(
      jsonEncode(data),
      status,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    pathsCalled.add('${options.method} ${options.path}');
    if (simulateOffline) {
      throw DioException(
        requestOptions: options,
        type: DioExceptionType.connectionError,
        message: 'Connection refused',
      );
    }

    final p = options.path;
    if (p == '/auth/login') {
      return _json({
        'success': true,
        'data': {
          'token': 'staff-tok',
          'user': {
            'id': 9,
            'fullName': 'Cashier One',
            'email': 'cashier@demo.in',
            'role': 'CASHIER',
          },
        },
      });
    }
    if (p == '/auth/logout') {
      return _json({'success': true, 'data': {}});
    }
    if (p == '/plans' || p == '/plans/public') {
      return _json({
        'success': true,
        'data': [
          {
            'id': 1,
            'code': 'END01',
            'name': 'Secure Endowment',
            'planType': 'ENDOWMENT',
            'minEntryAge': 18,
            'maxEntryAge': 55,
            'minTerm': 10,
            'maxTerm': 30,
            'maxMaturityAge': 65,
            'minSumAssured': 100000,
            'maxSumAssured': 10000000,
            'sumAssuredStep': 10000,
            'bonusRatePer1000': 45,
            'graceDays': 30,
            'graceDaysMonthly': 15,
            'isActive': true,
          },
        ],
      });
    }
    if (p == '/quotes' || p == '/quotes/public') {
      return _json({
        'success': true,
        'data': {
          'age': 30,
          'ratePer1000': 4.5,
          'basePremium': 4500,
          'termFactor': 1.0,
          'rebate': 200,
          'tobaccoExtra': 0,
          'annualPremium': 4300,
          'modalLoading': 6,
          'installmentsPerYear': 12,
          'installmentPremium': 379.83,
        },
      });
    }
    if (p == '/policies') {
      return _json({
        'success': true,
        'data': {
          'items': [
            {
              'id': 1,
              'policyNumber': 'LI000001',
              'status': 'IN_FORCE',
              'sumAssured': 1000000,
              'termYears': 20,
              'paymentMode': 'YEARLY',
              'installmentPremium': 4300,
              'annualPremium': 4300,
              'commencementDate': '2021-01-01',
              'maturityDate': '2041-01-01',
              'plan': {'name': 'Secure Endowment', 'planType': 'ENDOWMENT'},
              'proposer': {'id': 1, 'fullName': 'Aarav Sharma', 'mobile': '9876543210'},
              'nextDue': {'dueDate': '2026-12-20', 'amount': 4300},
              'yearsPaid': 5,
            },
          ],
          'total': 1,
          'page': 1,
          'limit': 50,
        },
      });
    }
    if (p == '/policies/1') {
      return _json({
        'success': true,
        'data': {
          'id': 1,
          'policyNumber': 'LI000001',
          'status': 'IN_FORCE',
          'sumAssured': 1000000,
          'termYears': 20,
          'paymentMode': 'YEARLY',
          'installmentPremium': 4300,
          'annualPremium': 4300,
          'commencementDate': '2021-01-01',
          'maturityDate': '2041-01-01',
          'plan': {'name': 'Secure Endowment', 'planType': 'ENDOWMENT'},
          'proposer': {
            'id': 1,
            'fullName': 'Aarav Sharma',
            'mobile': '9876543210',
            'pan': 'ABCDE1234F',
          },
          'nominees': [
            {
              'id': 1,
              'fullName': 'Meera Sharma',
              'relation': 'SPOUSE',
              'dateOfBirth': '1994-05-01',
              'sharePercent': 100,
            },
          ],
          'nextDue': {'dueDate': '2026-12-20', 'amount': 4300},
          'overdueCount': 0,
          'yearsPaid': 5,
        },
      });
    }
    if (p == '/policies/1/schedule') {
      return _json({
        'success': true,
        'data': [
          {
            'id': 1,
            'installmentNumber': 1,
            'dueDate': '2021-01-01',
            'amount': 4300,
            'status': 'PAID',
            'paidDate': '2021-01-01',
          },
        ],
      });
    }
    if (p == '/policies/1/receipts' || p == '/receipts') {
      return _json({
        'success': true,
        'data': {
          'items': [
            {
              'id': 1,
              'policyId': 1,
              'policyNumber': 'LI000001',
              'receiptNumber': 'RC000001',
              'receiptType': 'FIRST_PREMIUM',
              'paymentMethod': 'UPI',
              'referenceNumber': 'UPI123',
              'amount': 4300,
              'receiptDate': '2021-01-01',
            },
          ],
          'total': 1,
          'page': 1,
          'limit': 20,
        },
      });
    }
    if (p == '/proposers') {
      return _json({
        'success': true,
        'data': {
          'items': [
            {
              'id': 1,
              'fullName': 'Aarav Sharma',
              'dateOfBirth': '1996-01-01',
              'gender': 'MALE',
              'mobile': '9876543210',
              'email': 'aarav@demo.in',
              'pan': 'ABCDE1234F',
              'address': 'Pune',
              'occupation': 'Engineer',
              'tobaccoUse': false,
            },
          ],
          'total': 1,
          'page': 1,
          'limit': 20,
        },
      });
    }
    if (p == '/proposals') {
      return _json({
        'success': true,
        'data': {
          'items': [
            {
              'id': 1,
              'proposalNumber': 'PR000001',
              'status': 'PENDING',
              'proposerName': 'Aarav Sharma',
              'planName': 'Secure Endowment',
              'sumAssured': 1000000,
              'termYears': 20,
              'paymentMode': 'YEARLY',
              'installmentPremium': 4300,
            },
          ],
          'total': 1,
          'page': 1,
          'limit': 20,
        },
      });
    }
    if (p == '/proposals/1') {
      return _json({
        'success': true,
        'data': {
          'id': 1,
          'proposalNumber': 'PR000001',
          'status': 'PENDING',
          'proposerName': 'Aarav Sharma',
          'planName': 'Secure Endowment',
          'sumAssured': 1000000,
          'termYears': 20,
          'paymentMode': 'YEARLY',
          'installmentPremium': 4300,
          'annualPremium': 4300,
          'nominees': [],
        },
      });
    }
    if (p == '/installments') {
      return _json({
        'success': true,
        'data': {
          'items': [
            {
              'id': 5,
              'policyId': 1,
              'policyNumber': 'LI000001',
              'proposerName': 'Aarav Sharma',
              'planName': 'Secure Endowment',
              'paymentMode': 'YEARLY',
              'agentName': 'Agent One',
              'dueDate': '2026-12-01',
              'amount': 4300,
              'status': 'DUE',
              'daysOverdue': 15,
              'lapseRisk': 'IN_GRACE',
            },
          ],
          'total': 1,
          'page': 1,
          'limit': 20,
        },
      });
    }
    if (p == '/claims') {
      return _json({
        'success': true,
        'data': {
          'items': [
            {
              'id': 1,
              'policyId': 1,
              'claimNumber': 'CL000001',
              'policyNumber': 'LI000001',
              'status': 'REGISTERED',
              'dateOfDeath': '2026-12-10',
              'causeCategory': 'NATURAL',
              'causeOfDeath': 'Cardiac arrest',
              'isEarlyClaim': false,
              'grossAmount': 1225000,
              'loanDeducted': 110000,
              'netPayable': 1115000,
            },
          ],
          'total': 1,
          'page': 1,
          'limit': 20,
        },
      });
    }
    if (p == '/loans') {
      return _json({
        'success': true,
        'data': {
          'items': [
            {
              'id': 10,
              'policyId': 1,
              'status': 'APPROVED',
              'principalRequested': 110250,
              'principalApproved': 110250,
              'principalOutstanding': 110250,
              'interestOutstanding': 0,
              'totalOutstanding': 110250,
              'interestRate': 10,
              'transactions': [],
            },
          ],
        },
      });
    }
    if (p == '/loans/eligibility/1') {
      return _json({
        'success': true,
        'data': {
          'eligible': true,
          'reason': null,
          'surrenderValue': 137812.5,
          'maxLoan': 110250,
          'openLoanId': 10,
        },
      });
    }
    if (p == '/loans/10') {
      return _json({
        'success': true,
        'data': {
          'id': 10,
          'policyId': 1,
          'status': 'APPROVED',
          'principalRequested': 110250,
          'principalApproved': 110250,
          'principalOutstanding': 110250,
          'interestOutstanding': 0,
          'totalOutstanding': 110250,
          'interestRate': 10,
          'transactions': [
            {
              'id': 1,
              'type': 'DISBURSEMENT',
              'amount': 110250,
              'interestPart': 0,
              'principalPart': 110250,
              'txnDate': '2026-12-01',
            },
          ],
        },
      });
    }
    if (p == '/surrenders/value/1') {
      return _json({
        'success': true,
        'data': {
          'eligible': true,
          'yearsPaid': 5,
          'gsv': 5160,
          'ssv': 137812.5,
          'factor': 0.45,
          'surrenderValue': 137812.5,
          'loanOutstanding': 0,
          'netPayable': 137812.5,
          'paidUpSumAssured': 250000,
          'bonus': 56250,
        },
      });
    }
    if (p == '/surrenders') {
      return _json({'success': true, 'data': {'items': []}});
    }
    if (p == '/revivals/quote/1') {
      return _json({
        'success': true,
        'data': {
          'ok': true,
          'arrearsAmount': 4300,
          'interestAmount': 195.09,
          'totalAmount': 4495.09,
          'daysElapsed': 184,
          'healthDeclarationRequired': true,
        },
      });
    }
    if (p == '/revivals') {
      return _json({'success': true, 'data': {'items': []}});
    }
    if (p == '/maturity/1') {
      return _json({
        'success': true,
        'data': {
          'asOnDate': '2041-01-01',
          'sumAssured': 1000000,
          'years': [
            {'year': 1, 'paidOnTime': true, 'bonus': 45000},
            {'year': 2, 'paidOnTime': true, 'bonus': 45000},
          ],
          'totalBonus': 900000,
          'terminalBonus': 50000,
          'total': 1950000,
        },
      });
    }
    if (p == '/timeline/1') {
      return _json({
        'success': true,
        'data': {
          'items': [
            {
              'fromStatus': null,
              'toStatus': 'IN_FORCE',
              'reason': 'Policy issued',
              'businessDate': '2021-01-01',
              'userName': 'Underwriter One',
            },
          ],
        },
      });
    }
    if (p == '/dashboard/summary') {
      return _json({
        'success': true,
        'data': {
          'month': '2026-12',
          'policiesIssued': 3,
          'premiumCollected': 12900,
          'installmentsOverdue': 1,
          'policiesLapsed': 0,
          'openClaims': 1,
          'loanOutstanding': 110250,
        },
      });
    }
    if (p == '/reports/premiumDue') {
      return _json({
        'success': true,
        'data': {
          'columns': [
            {'key': 'policyNumber', 'label': 'Policy', 'type': 'text'},
            {'key': 'amount', 'label': 'Amount', 'type': 'money'},
          ],
          'rows': [
            {'policyNumber': 'LI000001', 'amount': 4300},
          ],
          'totals': {'amount': 4300},
        },
      });
    }
    if (p == '/claims/documents') {
      return _json({
        'success': true,
        'data': {
          'documents': [
            'Claim form',
            'Death certificate',
            'Policy document',
            'Nominee identity and bank proof',
          ],
        },
      });
    }

    return _json({'success': true, 'data': {}});
  }
}

class _FixedAuthNotifier extends AuthNotifier {
  final AuthUser _user;
  _FixedAuthNotifier(this._user);

  @override
  AuthState build() => AuthState(initialized: true, seenOnboarding: true, user: _user);
}

void main() {
  setUpAll(() {
    GoogleFonts.config.allowRuntimeFetching = false;
  });

  Widget buildApp(
    Widget screen,
    _ApiTestAdapter adapter, {
    AuthUser? user,
    Size size = const Size(360, 800),
  }) {
    final storage = _MemStorage();
    final dio = Dio(BaseOptions(baseUrl: 'http://localhost:4000/api/v1'));
    dio.httpClientAdapter = adapter;
    final client = ApiClient(tokenStorage: storage, dio: dio);

    return ProviderScope(
      key: UniqueKey(),
      overrides: [
        tokenStorageProvider.overrideWithValue(storage),
        apiClientProvider.overrideWithValue(client),
        if (user != null)
          authProvider.overrideWith(() => _FixedAuthNotifier(user)),
      ],
      child: MediaQuery(
        data: MediaQueryData(size: size, disableAnimations: true),
        child: MaterialApp(
          theme: buildNbTheme(),
          home: screen,
        ),
      ),
    );
  }

  testWidgets('Staff login shows "Please use the web portal"', (tester) async {
    final adapter = _ApiTestAdapter();
    await tester.pumpWidget(buildApp(const LoginScreen(), adapter));
    await tester.pumpAndSettle();

    await tester.enterText(
        find.byType(TextFormField).at(0), 'cashier@demo.in');
    await tester.enterText(find.byType(TextFormField).at(1), 'pass1234');
    await tester.tap(find.widgetWithText(NbButton, 'Sign in'));
    await tester.pumpAndSettle();

    expect(find.text('Please use the web portal'), findsOneWidget);
    expect(adapter.pathsCalled, contains('POST /auth/login'));
    expect(adapter.pathsCalled, contains('POST /auth/logout'));
  });

  testWidgets('QuoteScreen connects to real quote API and displays AC-1 + offline error',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _ApiTestAdapter();
    await tester.pumpWidget(buildApp(const QuoteScreen(isPublic: true), adapter));
    await tester.pumpAndSettle();

    final calcBtn = find.text('Calculate premium');
    await tester.ensureVisible(calcBtn);
    await tester.tap(calcBtn);
    await tester.pumpAndSettle();

    expect(find.text('₹379.83'), findsNWidgets(2));
    expect(find.text('Show your working'), findsOneWidget);
    expect(adapter.pathsCalled, contains('POST /quotes/public'));

    // Verify offline error state renders cleanly
    adapter.simulateOffline = true;
    await tester.ensureVisible(calcBtn);
    await tester.tap(calcBtn);
    await tester.pumpAndSettle();
    expect(find.text('Connection issue'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Customer & Agent homes, Surrender, Loan, Revival, Maturity, Timeline, Claims & Reports connect to real APIs',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final customer = AuthUser(
      id: 2,
      fullName: 'Aarav',
      email: 'customer1@demo.in',
      roleRaw: 'CUSTOMER',
    );
    final agent = AuthUser(
      id: 3,
      fullName: 'Agent One',
      email: 'agent1@demo.in',
      roleRaw: 'AGENT',
    );

    final adapter = _ApiTestAdapter();
    await tester.pumpWidget(
      buildApp(const Scaffold(body: CustomerHomeScreen()), adapter, user: customer),
    );
    await tester.pumpAndSettle();
    expect(find.text('LI000001'), findsOneWidget);
    expect(find.text('₹1,10,250.00'), findsWidgets);

    await tester.pumpWidget(
      buildApp(const Scaffold(body: AgentHomeScreen()), adapter, user: agent),
    );
    await tester.pumpAndSettle();
    expect(find.text('₹12,900.00'), findsOneWidget);
    expect(adapter.pathsCalled, contains('GET /dashboard/summary'));

    await tester.pumpWidget(buildApp(const SurrenderScreen(policyId: 1), adapter, user: customer));
    await tester.pumpAndSettle();
    expect(find.text('₹1,37,812.50'), findsWidgets);

    await tester.pumpWidget(buildApp(const LoanScreen(policyId: 1), adapter, user: customer));
    await tester.pumpAndSettle();
    expect(find.text('₹1,10,250.00'), findsWidgets);

    await tester.pumpWidget(buildApp(const RevivalScreen(policyId: 1), adapter, user: customer));
    await tester.pumpAndSettle();
    expect(find.text('₹4,495.09'), findsWidgets);

    await tester.pumpWidget(buildApp(const MaturityScreen(policyId: 1), adapter, user: customer));
    await tester.pumpAndSettle();
    expect(find.text('₹19,50,000.00'), findsWidgets);

    await tester.pumpWidget(buildApp(const TimelineScreen(policyId: 1), adapter, user: customer));
    await tester.pumpAndSettle();
    expect(find.text('Policy issued'), findsOneWidget);

    await tester.pumpWidget(buildApp(const RegisterClaimScreen(), adapter, user: agent));
    await tester.pumpAndSettle();
    expect(find.text('Required documents checklist'), findsOneWidget);

    await tester.pumpWidget(buildApp(const AgentReportsScreen(), adapter, user: agent));
    await tester.pumpAndSettle();
    expect(find.text('LI000001'), findsWidgets);

    await tester.pumpWidget(buildApp(const PoliciesListScreen(), adapter, user: customer));
    await tester.pumpAndSettle();
    expect(find.text('LI000001'), findsOneWidget);

    await tester.pumpWidget(buildApp(const PolicyDetailScreen(policyId: 1), adapter, user: customer));
    await tester.pumpAndSettle();
    expect(find.text('Meera Sharma (Spouse)'), findsOneWidget);

    await tester.pumpWidget(buildApp(const PolicyScheduleScreen(policyId: 1), adapter, user: customer));
    await tester.pumpAndSettle();
    expect(find.text('Instalment #1'), findsOneWidget);

    await tester.pumpWidget(buildApp(const PolicyReceiptsScreen(policyId: 1), adapter, user: customer));
    await tester.pumpAndSettle();
    expect(find.text('RC000001'), findsOneWidget);

    await tester.pumpWidget(buildApp(const DueListScreen(), adapter, user: agent));
    await tester.pumpAndSettle();
    expect(find.text('15 days overdue (Yearly)'), findsOneWidget);

    await tester.pumpWidget(buildApp(const RecordPaymentScreen(), adapter, user: agent));
    await tester.pumpAndSettle();
    expect(find.text('Whole instalments (BR-07)'), findsOneWidget);

    await tester.pumpWidget(buildApp(const CustomersProposalsScreen(), adapter, user: agent));
    await tester.pumpAndSettle();
    expect(find.text('Aarav Sharma'), findsOneWidget);

    await tester.pumpWidget(buildApp(const NewProposalWizardScreen(), adapter, user: agent));
    await tester.pumpAndSettle();
    expect(find.text('1. Proposer details (FR-05)'), findsOneWidget);

    await tester.pumpWidget(buildApp(const ProposalDetailScreen(proposalId: 1), adapter, user: agent));
    await tester.pumpAndSettle();
    expect(find.text('PR000001'), findsOneWidget);

    await tester.pumpWidget(buildApp(const ClaimsListScreen(), adapter, user: agent));
    await tester.pumpAndSettle();
    expect(find.text('CL000001'), findsOneWidget);

    await tester.pumpWidget(buildApp(const Scaffold(body: MoreScreen()), adapter, user: agent));
    await tester.pumpAndSettle();
    expect(find.text('Agent reports (FR-26)'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('LandingScreen renders all 8 sections in Cream + 12+ light colors and calls /plans/public & /quotes/public',
      (tester) async {
    expect(NbColors.paper, const Color(0xFFFFF8EB));
    final lightColors = {
      NbColors.paper,
      NbColors.creamAlt,
      NbColors.subtleSurface,
      NbColors.marigold,
      NbColors.mint,
      NbColors.coral,
      NbColors.lilac,
      NbColors.sky,
      NbColors.peach,
      NbColors.lemon,
      NbColors.blush,
      NbColors.sage,
      NbColors.aqua,
      NbColors.apricot,
      NbColors.softCobalt,
    };
    expect(lightColors.length, greaterThanOrEqualTo(12));

    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _ApiTestAdapter();
    await tester.pumpWidget(buildApp(const LandingScreen(), adapter));
    await tester.pumpAndSettle();

    expect(find.text('LifeGuard'), findsOneWidget);
    expect(find.text('3D Policy Life Line'), findsOneWidget);
    expect(find.text('Live instant premium calculator'), findsOneWidget);
    expect(adapter.pathsCalled.any((c) => c.contains('/plans/public')), isTrue);

    // Trigger real public quote from Landing Section 1
    await tester.ensureVisible(find.text('Calculate live quote'));
    await tester.tap(find.text('Calculate live quote'));
    await tester.pumpAndSettle();
    expect(adapter.pathsCalled.any((c) => c.contains('/quotes/public')), isTrue);
    expect(find.text('₹4,300.00'), findsWidgets);

    // Scroll down to inspect Sections 2..8
    await tester.ensureVisible(find.text('How a policy lives for 10 to 30 years'));
    expect(find.text('How a policy lives for 10 to 30 years'), findsOneWidget);

    await tester.ensureVisible(find.text('Grace, lapse, paid-up and revival in real time'));
    expect(find.text('Grace, lapse, paid-up and revival in real time'), findsOneWidget);

    await tester.ensureVisible(find.text('Built for all six insurance roles'));
    await tester.tap(find.text('Underwriter'));
    await tester.pumpAndSettle();
    expect(find.text('Web Portal Only'), findsWidgets);
    expect(
      find.text(
        'Review pending proposals, verify KYC & nominee structure, approve or decline',
      ),
      findsOneWidget,
    );

    await tester.ensureVisible(find.text('Frequently asked policy questions'));
    expect(find.text('Frequently asked policy questions'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
      'CustomerHomeScreen derives real Next due from /installments even when /policies omits nextDue & shows Quick actions',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _NoListNextDueAdapter();
    final customer = AuthUser(
      id: 2,
      fullName: 'Aarav',
      email: 'customer1@demo.in',
      roleRaw: 'CUSTOMER',
    );

    await tester.pumpWidget(
      buildApp(
        const Scaffold(body: CustomerHomeScreen()),
        adapter,
        user: customer,
      ),
    );
    await tester.pumpAndSettle();

    expect(adapter.pathsCalled, contains('GET /installments'));
    expect(find.text('₹4,300.00'), findsWidgets);
    expect(find.textContaining('LI000001 · 2026-12-01'), findsOneWidget);
    expect(find.text('Quick actions'), findsOneWidget);
    expect(find.text('Payments & receipts'), findsOneWidget);
    expect(find.text('Change password'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('AgentHomeScreen displays all 6 quick actions and KPI affordances',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(1440, 900));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _ApiTestAdapter();
    final agent = AuthUser(
      id: 3,
      fullName: 'Agent One',
      email: 'agent1@demo.in',
      roleRaw: 'AGENT',
    );

    await tester.pumpWidget(
      buildApp(
        const Scaffold(body: AgentHomeScreen()),
        adapter,
        user: agent,
        size: const Size(1440, 900),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('New proposal (FR-05)'), findsOneWidget);
    expect(find.text('Due follow-ups (FR-11)'), findsOneWidget);
    expect(find.text('Record payment (FR-12)'), findsOneWidget);
    expect(find.text('Quick quote (FR-01)'), findsOneWidget);
    expect(find.text('Register claim (FR-20)'), findsOneWidget);
    expect(find.text('Agent reports (FR-26)'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('RevivalScreen blocks duplicate form when PENDING revival exists',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _PendingRevivalAdapter();
    final customer = AuthUser(
      id: 2,
      fullName: 'Aarav',
      email: 'customer1@demo.in',
      roleRaw: 'CUSTOMER',
    );

    await tester.pumpWidget(
      buildApp(const RevivalScreen(policyId: 1), adapter, user: customer),
    );
    await tester.pumpAndSettle();

    expect(
      find.text('A revival request is pending Underwriter review.'),
      findsOneWidget,
    );
    expect(find.text('Submit revival request'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('RegisterScreen & ChangePasswordScreen validate and animate cleanly',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _ApiTestAdapter();
    await tester.pumpWidget(
      ProviderScope(
        key: UniqueKey(),
        child: MediaQuery(
          data: const MediaQueryData(
            size: Size(360, 800),
            disableAnimations: false,
          ),
          child: MaterialApp(
            theme: buildNbTheme(),
            home: const Scaffold(
              body: Column(
                children: [
                  NbStatCard(
                    label: 'Count up',
                    value: '₹4,300.00',
                    icon: LucideIcons.indianRupee,
                  ),
                  SizedBox(height: 8),
                  NbAnimateEntry(
                    index: 1,
                    child: Text('Animated block'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();
    expect(find.text('₹4,300.00'), findsOneWidget);
    expect(find.text('Animated block'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(buildApp(const ChangePasswordScreen(), adapter));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Update password'));
    await tester.pumpAndSettle();
    expect(find.text('Enter your current password'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(buildApp(const RegisterScreen(), adapter));
    await tester.pumpAndSettle();
    expect(find.text('Request portal access'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  _registerFullWorkflowTests(buildApp);
  _registerRegressionFixTests(buildApp);
}

class _RegressionAdapter extends _ApiTestAdapter {
  bool refuseQuote = false;
  bool failProposalPan = false;
  String quoteDobSeen = '';

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final p = options.uri.path.replaceFirst('/api/v1', '');
    if (p == '/plans/public' || p == '/plans') {
      pathsCalled.add('${options.method} $p');
      return _json({
        'success': true,
        'data': {
          'items': [
            {
              'id': 1,
              'code': 'END01',
              'name': 'Secure Endowment',
              'planType': 'ENDOWMENT',
              'minEntryAge': 18,
              'maxEntryAge': 55,
              'minTerm': 10,
              'maxTerm': 30,
              'maxMaturityAge': 65,
              'minSumAssured': 100000,
              'maxSumAssured': 10000000,
              'sumAssuredStep': 10000,
              'bonusRatePer1000': 45,
              'graceDays': 30,
              'graceDaysMonthly': 15,
              'isActive': true,
            },
            {
              'id': 2,
              'code': 'TRM01',
              'name': 'Shield Term',
              'planType': 'TERM',
              'minEntryAge': 18,
              'maxEntryAge': 50,
              'minTerm': 5,
              'maxTerm': 25,
              'maxMaturityAge': 65,
              'minSumAssured': 500000,
              'maxSumAssured': 50000000,
              'sumAssuredStep': 50000,
              'bonusRatePer1000': 0,
              'graceDays': 30,
              'graceDaysMonthly': 15,
              'isActive': true,
            },
          ],
        },
      });
    }
    if (p == '/quotes' || p == '/quotes/public') {
      pathsCalled.add('${options.method} $p');
      if (options.data is Map) {
        quoteDobSeen = (options.data['dateOfBirth'] ?? '').toString();
      }
      if (refuseQuote) {
        return _json({
          'success': true,
          'data': {
            'ok': false,
            'age': 58,
            'errors': ['Entry age above 55'],
          },
        });
      }
      return super.fetch(options, requestStream, cancelFuture);
    }
    if (p == '/accessRequests' && options.method == 'POST') {
      pathsCalled.add('POST /accessRequests');
      return _json({
        'success': true,
        'data': {'id': 99, 'status': 'PENDING'},
      }, 201);
    }
    if (p == '/proposals' && options.method == 'POST' && failProposalPan) {
      pathsCalled.add('POST /proposals');
      return _json({
        'success': false,
        'error': {
          'code': 'DUPLICATE_PROPOSER',
          'message': 'Mobile or PAN already belongs to another proposer.',
          'fields': {'proposer.pan': 'PAN already registered.'},
        },
      }, 409);
    }
    return super.fetch(options, requestStream, cancelFuture);
  }
}

void _registerRegressionFixTests(
  Widget Function(Widget, _ApiTestAdapter, {AuthUser? user, Size size})
      buildApp,
) {
  testWidgets(
      'QuoteScreen displays AC-2 underwriting refusal card instead of ₹0.00 & hides agent proposal CTA',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _RegressionAdapter()..refuseQuote = true;
    final agent = AuthUser(
      id: 3,
      fullName: 'Agent One',
      email: 'agent1@demo.in',
      roleRaw: 'AGENT',
    );

    await tester.pumpWidget(
      buildApp(const QuoteScreen(isPublic: false), adapter, user: agent),
    );
    await tester.pumpAndSettle();

    final calcBtn = find.text('Calculate premium');
    await tester.ensureVisible(calcBtn);
    await tester.tap(calcBtn);
    await tester.pumpAndSettle();

    expect(find.text('Quote refused (underwriting limits)'), findsOneWidget);
    expect(find.text('• Entry age above 55'), findsOneWidget);
    expect(find.text('Quoted instalment'), findsNothing);
    expect(find.text('Start proposal with this quote'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
      'NbSelect updates selected plan when Section 4 Quote Shield Term is tapped on LandingScreen',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _RegressionAdapter();
    await tester.pumpWidget(buildApp(const LandingScreen(), adapter));
    await tester.pumpAndSettle();

    expect(find.text('Secure Endowment (ENDOWMENT)'), findsOneWidget);

    final quoteTermBtn = find.text('Quote Shield Term');
    await tester.ensureVisible(quoteTermBtn);
    await tester.tap(quoteTermBtn);
    await tester.pumpAndSettle();

    await tester.ensureVisible(find.text('Live instant premium calculator'));
    await tester.pumpAndSettle();
    expect(find.text('Shield Term (TERM)'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
      'RegisterScreen submits POST /accessRequests and renders confirmation',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _RegressionAdapter();
    await tester.pumpWidget(buildApp(const RegisterScreen(), adapter));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextFormField).at(0), 'Priya Nair');
    await tester.enterText(find.byType(TextFormField).at(1), 'priya@demo.in');
    await tester.enterText(find.byType(TextFormField).at(2), '9876543211');
    final submitBtn = find.widgetWithText(NbButton, 'Submit access request');
    await tester.ensureVisible(submitBtn);
    await tester.tap(submitBtn);
    await tester.pumpAndSettle();

    expect(adapter.pathsCalled, contains('POST /accessRequests'));
    expect(find.byType(NbTextField), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
      'NewProposalWizardScreen blocks Step 2 advance on refused quote & shows proposer.pan conflict error',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _RegressionAdapter()
      ..refuseQuote = true
      ..failProposalPan = true;
    final agent = AuthUser(
      id: 3,
      fullName: 'Agent One',
      email: 'agent1@demo.in',
      roleRaw: 'AGENT',
    );

    Future<void> scrollAndTap(Finder finder) async {
      await tester.scrollUntilVisible(
        finder,
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.pumpAndSettle();
      await tester.ensureVisible(finder);
      await tester.pumpAndSettle();
      await tester.tap(finder);
      await tester.pumpAndSettle();
    }

    Future<void> enterByLabel(String label, String text) async {
      final field = find.descendant(
        of: find.widgetWithText(NbTextField, label),
        matching: find.byType(TextFormField),
      );
      await tester.scrollUntilVisible(
        field,
        150,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.pumpAndSettle();
      await tester.enterText(field, text);
      await tester.pumpAndSettle();
    }

    await tester.pumpWidget(
      buildApp(
        const NewProposalWizardScreen(
          initialQuoteData: {
            'dob': '1995-05-01',
            'sumAssured': '1000000',
            'termYears': 20,
            'paymentMode': 'YEARLY',
          },
        ),
        adapter,
        user: agent,
      ),
    );
    await tester.pumpAndSettle();

    await enterByLabel('Full name', 'Meera Rao');
    await enterByLabel('Mobile (10 digits)', '9876540000');
    await enterByLabel('PAN (e.g. ABCDE1234F)', 'ABCDE1234F');
    await enterByLabel('Address', '22 Park St');
    await enterByLabel('Occupation', 'Doctor');
    await scrollAndTap(find.text('Next: Plan & Quote'));

    expect(find.text('Quote refused by underwriting rules'), findsOneWidget);
    expect(find.text('• Entry age above 55'), findsOneWidget);

    await scrollAndTap(find.text('Next: Nominees'));
    expect(find.text('2. Plan & live quote'), findsOneWidget);

    // Clear quote refusal and complete submission to verify proposer.pan server error mapping
    adapter.refuseQuote = false;
    await scrollAndTap(find.text('Refresh quote'));
    expect(find.text('Quote refused by underwriting rules'), findsNothing);

    await scrollAndTap(find.text('Next: Nominees'));
    await enterByLabel('Nominee full name', 'Surya Rao');
    await enterByLabel('Share %', '100');
    await scrollAndTap(find.text('Next: Review'));
    await scrollAndTap(find.text('Submit proposal'));

    expect(find.textContaining('PAN already registered.'), findsOneWidget);
    final fixBtn = find.widgetWithText(NbButton, 'Fix proposer details');
    await tester.ensureVisible(fixBtn);
    await tester.tap(fixBtn);
    await tester.pumpAndSettle();
    expect(find.text('1. Proposer details (FR-05)'), findsOneWidget);
    expect(find.text('PAN already registered.'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
      'Charts, lifecycle flowcharts, and sanitized copy render cleanly at 360px & 1440px across screens',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _RegressionAdapter();
    final customer = AuthUser(
      id: 2,
      fullName: 'Aarav',
      email: 'customer1@example.com',
      roleRaw: 'CUSTOMER',
    );
    final agent = AuthUser(
      id: 3,
      fullName: 'Agent One',
      email: 'agent1@example.com',
      roleRaw: 'AGENT',
    );

    // 1. Landing renders lifecycle flowchart & contains zero raw API endpoints/demo hints
    await tester.pumpWidget(buildApp(const LandingScreen(), adapter));
    await tester.pumpAndSettle();
    expect(find.text('End-to-end policy lifecycle flowchart'), findsOneWidget);
    expect(find.textContaining('POST /'), findsNothing);
    expect(find.textContaining('GET /api/v1'), findsNothing);
    expect(find.textContaining('/accessRequests'), findsNothing);
    expect(find.textContaining('Bearer Token'), findsNothing);
    expect(find.textContaining('httpOnly Cookie'), findsNothing);

    // 2. CustomerHome renders fl_chart protection breakdown donut
    await tester.pumpWidget(
      buildApp(const Scaffold(body: CustomerHomeScreen()), adapter, user: customer),
    );
    await tester.pumpAndSettle();
    expect(find.text('Portfolio protection breakdown'), findsOneWidget);
    expect(tester.takeException(), isNull);

    // 3. AgentHome renders bar chart & workflow diagram
    await tester.pumpWidget(
      buildApp(const Scaffold(body: AgentHomeScreen()), adapter, user: agent),
    );
    await tester.pumpAndSettle();
    expect(find.textContaining('Monthly activity overview'), findsOneWidget);
    expect(find.text('Agent workflow'), findsOneWidget);
    expect(tester.takeException(), isNull);

    // 4. PolicyDetail renders term progress & lifecycle map at 360px
    await tester.pumpWidget(
      buildApp(const PolicyDetailScreen(policyId: 1), adapter, user: customer),
    );
    await tester.pumpAndSettle();
    expect(find.text('Term progress'), findsOneWidget);
    expect(find.text('Policy lifecycle diagram'), findsOneWidget);
    expect(tester.takeException(), isNull);

    // 5. Surrender & Loan render visual charts & flow diagram
    await tester.pumpWidget(
      buildApp(const SurrenderScreen(policyId: 1), adapter, user: customer),
    );
    await tester.pumpAndSettle();
    expect(find.text('Surrender value & payout breakdown'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(
      buildApp(const LoanScreen(policyId: 1), adapter, user: customer),
    );
    await tester.pumpAndSettle();
    expect(find.textContaining('Loan ceiling & utilization'), findsOneWidget);
    expect(find.text('Interest-first loan repayment flow'), findsOneWidget);
    expect(tester.takeException(), isNull);

    // 6. ProposalDetail, Timeline & AgentReports render pipeline/visual summaries cleanly at 1440px
    await tester.binding.setSurfaceSize(const Size(1440, 900));
    await tester.pumpWidget(
      buildApp(
        const ProposalDetailScreen(proposalId: 1),
        adapter,
        user: agent,
        size: const Size(1440, 900),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Approval & issue pipeline'), findsOneWidget);

    await tester.pumpWidget(
      buildApp(
        const TimelineScreen(policyId: 1),
        adapter,
        user: customer,
        size: const Size(1440, 900),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Transition path'), findsOneWidget);

    await tester.pumpWidget(
      buildApp(
        const AgentReportsScreen(),
        adapter,
        user: agent,
        size: const Size(1440, 900),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Due amounts by policy'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}

class _NoListNextDueAdapter extends _ApiTestAdapter {
  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final p = options.uri.path.replaceFirst('/api/v1', '');
    if (p == '/policies') {
      pathsCalled.add('${options.method} $p');
      return ResponseBody.fromString(
        jsonEncode({
          'success': true,
          'data': {
            'items': [
              {
                'id': 1,
                'policyNumber': 'LI000001',
                'status': 'IN_FORCE',
                'sumAssured': 1000000,
                'termYears': 20,
                'paymentMode': 'YEARLY',
                'installmentAmount': 4300,
                'annualPremium': 4300,
                'commencementDate': '2021-01-01',
                'maturityDate': '2041-01-01',
                'planName': 'Secure Endowment',
                'planType': 'ENDOWMENT',
                'proposerName': 'Aarav Sharma',
                'proposerMobile': '9876543210',
              },
            ],
            'total': 1,
            'page': 1,
            'limit': 50,
          },
        }),
        200,
        headers: {
          Headers.contentTypeHeader: [Headers.jsonContentType],
        },
      );
    }
    return super.fetch(options, requestStream, cancelFuture);
  }
}

class _PendingRevivalAdapter extends _ApiTestAdapter {
  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final p = options.uri.path.replaceFirst('/api/v1', '');
    if (p == '/revivals') {
      pathsCalled.add('${options.method} $p');
      return ResponseBody.fromString(
        jsonEncode({
          'success': true,
          'data': {
            'items': [
              {
                'id': 2,
                'policyId': 1,
                'status': 'PENDING',
                'totalAmount': 4495.09,
                'arrearsAmount': 4300,
                'interestAmount': 195.09,
              },
            ],
          },
        }),
        200,
        headers: {
          Headers.contentTypeHeader: [Headers.jsonContentType],
        },
      );
    }
    return super.fetch(options, requestStream, cancelFuture);
  }
}

void _registerFullWorkflowTests(
  Widget Function(Widget, _ApiTestAdapter, {AuthUser? user, Size size})
      buildApp,
) {
  testWidgets(
      '4-step NewProposalWizard, ProposalDetail, RecordPayment, RegisterClaim & DueList SMS/segments work end-to-end',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _FullWorkflowAdapter();
    final agent = AuthUser(
      id: 3,
      fullName: 'Agent One',
      email: 'agent1@demo.in',
      roleRaw: 'AGENT',
    );

    Future<void> scrollAndTap(Finder finder) async {
      await tester.scrollUntilVisible(
        finder,
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.pumpAndSettle();
      await tester.ensureVisible(finder);
      await tester.pumpAndSettle();
      await tester.tap(finder);
      await tester.pumpAndSettle();
    }

    Future<void> enterByLabel(String label, String text) async {
      final field = find.descendant(
        of: find.widgetWithText(NbTextField, label),
        matching: find.byType(TextFormField),
      );
      await tester.scrollUntilVisible(
        field,
        150,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.pumpAndSettle();
      await tester.enterText(field, text);
      await tester.pumpAndSettle();
    }

    // 1. Complete 4-step Proposal Wizard -> PR000012
    await tester.pumpWidget(
      buildApp(
        const NewProposalWizardScreen(
          initialQuoteData: {
            'dob': '1995-05-01',
            'sumAssured': '1000000',
            'termYears': 20,
            'paymentMode': 'YEARLY',
          },
        ),
        adapter,
        user: agent,
      ),
    );
    await tester.pumpAndSettle();

    await enterByLabel('Full name', 'Rohan Verma');
    await enterByLabel('Mobile (10 digits)', '9876501234');
    // Leave Email (optional) blank to verify Zod optional-email compatibility
    await enterByLabel('PAN (e.g. ABCDE1234F)', 'ABCDE9999F');
    await enterByLabel('Address', '10 MG Road, Bengaluru');
    await enterByLabel('Occupation', 'Architect');
    await scrollAndTap(find.text('Next: Plan & Quote'));

    expect(find.text('2. Plan & live quote'), findsOneWidget);
    await scrollAndTap(find.text('Next: Nominees'));

    expect(find.text('Nominee share total (BR-05)'), findsOneWidget);
    await enterByLabel('Nominee full name', 'Kavita Verma');
    await enterByLabel('Share %', '100');
    await scrollAndTap(find.text('Next: Review'));

    expect(find.text('4. Review & submit'), findsOneWidget);
    await scrollAndTap(find.text('Submit proposal'));

    expect(adapter.pathsCalled, contains('POST /proposals'));
    expect(find.text('PR000012'), findsOneWidget);
    expect(tester.takeException(), isNull);

    // 2. ProposalDetail renders flat backend proposer & checked firstReceipt step
    await tester.pumpWidget(
      buildApp(const ProposalDetailScreen(proposalId: 4), adapter, user: agent),
    );
    await tester.pumpAndSettle();
    expect(find.text('PR000004'), findsOneWidget);
    expect(find.text('Name: Aarav Sharma'), findsOneWidget);
    expect(find.text('PAN: ABXXXXX34F'), findsOneWidget);
    expect(find.byIcon(Icons.check), findsAtLeastNWidgets(3));
    expect(tester.takeException(), isNull);

    // 3. RecordPayment increments instalments (2x -> ₹8,600.00) & generates RC000009
    await tester.pumpWidget(
      buildApp(const RecordPaymentScreen(), adapter, user: agent),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(NbButton, '+'));
    await tester.pumpAndSettle();
    expect(find.text('₹8,600.00'), findsOneWidget);
    await tester.enterText(find.byType(TextFormField).first, 'UPI999888');
    await tester.tap(find.widgetWithText(NbButton, 'Record payment'));
    await tester.pumpAndSettle();
    expect(adapter.pathsCalled, contains('POST /receipts'));
    expect(find.text('RC000009'), findsOneWidget);
    expect(tester.takeException(), isNull);

    // 4. RegisterClaim submits CL000005 and shows backend 'documents' list
    await tester.pumpWidget(
      buildApp(const RegisterClaimScreen(), adapter, user: agent),
    );
    await tester.pumpAndSettle();
    await enterByLabel('Cause of death details', 'Natural cardiac event');
    await scrollAndTap(find.widgetWithText(NbButton, 'Register claim'));
    expect(adapter.pathsCalled, contains('POST /claims'));
    expect(find.text('CL000005'), findsOneWidget);
    expect(find.text('• Claim form'), findsOneWidget);
    expect(tester.takeException(), isNull);

    // 5. DueList switches to Receipts segment cleanly
    await tester.pumpWidget(
      buildApp(
        const Scaffold(
          body: DueListScreen(embedded: true, showReceiptsSegment: true),
        ),
        adapter,
        user: agent,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Receipts'));
    await tester.pumpAndSettle();
    expect(find.text('RC000001'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('AppRouter enforces role isolation and transitions cleanly',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(1440, 900));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final adapter = _FullWorkflowAdapter();
    final storage = _MemStorage();
    final dio = Dio(BaseOptions(baseUrl: 'http://localhost:4000/api/v1'));
    dio.httpClientAdapter = adapter;
    final client = ApiClient(tokenStorage: storage, dio: dio);
    final customer = AuthUser(
      id: 2,
      fullName: 'Aarav',
      email: 'customer1@demo.in',
      roleRaw: 'CUSTOMER',
    );

    final container = ProviderContainer(
      overrides: [
        tokenStorageProvider.overrideWithValue(storage),
        apiClientProvider.overrideWithValue(client),
        authProvider.overrideWith(() => _FixedAuthNotifier(customer)),
      ],
    );
    addTearDown(container.dispose);

    final router = container.read(appRouterProvider);
    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: MediaQuery(
          data: const MediaQueryData(
            size: Size(1440, 900),
            disableAnimations: true,
          ),
          child: MaterialApp.router(
            theme: buildNbTheme(),
            routerConfig: router,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // Customer trying agent-only route redirects safely to /customer
    router.go('/proposals/new');
    await tester.pumpAndSettle();
    expect(find.text('Hello, Aarav'), findsOneWidget);
    expect(find.text('Quick actions'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
      'Remaining Flutter screens render & respond at 360px and 1440px without overflow',
      (tester) async {
    final adapter = _ApiTestAdapter();
    final agent = AuthUser(
      id: 4,
      fullName: 'Agent One',
      email: 'agent1@demo.in',
      roleRaw: 'AGENT',
    );
    final customer = AuthUser(
      id: 2,
      fullName: 'Customer One',
      email: 'customer1@demo.in',
      roleRaw: 'CUSTOMER',
    );

    // 1. Onboarding at compact phone (360x640)
    await tester.binding.setSurfaceSize(const Size(360, 640));
    await tester.pumpWidget(
      buildApp(const OnboardingScreen(), adapter, size: const Size(360, 640)),
    );
    await tester.pumpAndSettle();
    expect(find.text('Instant transparent quotes'), findsOneWidget);
    await tester.tap(find.text('Next'));
    await tester.pumpAndSettle();
    expect(find.text('Proposals, dues & revivals'), findsOneWidget);
    await tester.tap(find.text('Next'));
    await tester.pumpAndSettle();
    expect(find.text('Get started'), findsOneWidget);
    expect(tester.takeException(), isNull);

    // 2. CustomersProposalsScreen at 360x800
    await tester.binding.setSurfaceSize(const Size(360, 800));
    await tester.pumpWidget(
      buildApp(
        const Scaffold(body: CustomersProposalsScreen()),
        adapter,
        user: agent,
        size: const Size(360, 800),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Aarav Sharma'), findsOneWidget);
    await tester.tap(find.text('Proposals'));
    await tester.pumpAndSettle();
    expect(find.text('PR000001'), findsOneWidget);
    await tester.tap(find.widgetWithText(ChoiceChip, 'Pending'));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);

    // 3. PoliciesListScreen at 360x800
    await tester.pumpWidget(
      buildApp(
        const PoliciesListScreen(),
        adapter,
        user: customer,
        size: const Size(360, 800),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('LI000001'), findsOneWidget);
    await tester.tap(find.widgetWithText(ChoiceChip, 'In force'));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);

    // 4. PolicyDetailScreen at 360x800 & 1440x900
    await tester.pumpWidget(
      buildApp(
        const PolicyDetailScreen(policyId: 1),
        adapter,
        user: customer,
        size: const Size(360, 800),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('LI000001'), findsOneWidget);
    expect(find.text('Instalment schedule'), findsOneWidget);
    expect(find.textContaining('Meera Sharma'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.binding.setSurfaceSize(const Size(1440, 900));
    await tester.pumpWidget(
      buildApp(
        const PolicyDetailScreen(policyId: 1),
        adapter,
        user: customer,
        size: const Size(1440, 900),
      ),
    );
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);

    // 5. PolicyScheduleScreen at 360x800
    await tester.binding.setSurfaceSize(const Size(360, 800));
    await tester.pumpWidget(
      buildApp(
        const PolicyScheduleScreen(policyId: 1),
        adapter,
        user: customer,
        size: const Size(360, 800),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Instalment #1'), findsOneWidget);
    await tester.tap(find.widgetWithText(ChoiceChip, 'Paid'));
    await tester.pumpAndSettle();
    expect(find.text('Instalment #1'), findsOneWidget);
    expect(tester.takeException(), isNull);

    // 6. PolicyReceiptsScreen (incl. Share button copy fallback) at 360x800
    await tester.pumpWidget(
      buildApp(
        const PolicyReceiptsScreen(policyId: 1),
        adapter,
        user: customer,
        size: const Size(360, 800),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('RC000001'), findsOneWidget);
    await tester.tap(find.text('Share receipt'));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);

    // 7. ClaimsListScreen + Claim Detail sheet at 360x800
    await tester.pumpWidget(
      buildApp(
        const ClaimsListScreen(),
        adapter,
        user: agent,
        size: const Size(360, 800),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('CL000001'), findsOneWidget);
    await tester.tap(find.widgetWithText(ChoiceChip, 'Registered'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('CL000001'));
    await tester.pumpAndSettle();
    expect(find.text('Claim details'), findsOneWidget);
    expect(tester.takeException(), isNull);

    // 8. MoreScreen (Agent) at 360x800 & 1440x900
    await tester.pumpWidget(
      buildApp(
        const Scaffold(body: MoreScreen()),
        adapter,
        user: agent,
        size: const Size(360, 800),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Agent reports (FR-26)'), findsOneWidget);
    expect(find.text('Sign out'), findsOneWidget);
    expect(tester.takeException(), isNull);

    addTearDown(() => tester.binding.setSurfaceSize(null));
  });
}

class _FullWorkflowAdapter extends _ApiTestAdapter {
  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final p = options.uri.path.replaceFirst('/api/v1', '');
    if (options.method == 'POST' && p == '/proposals') {
      pathsCalled.add('POST /proposals');
      return _json({
        'success': true,
        'data': {
          'id': 12,
          'proposalNumber': 'PR000012',
          'status': 'PENDING',
          'proposerName': 'Rohan Verma',
          'planName': 'Secure Endowment',
          'sumAssured': 1000000,
          'termYears': 20,
          'paymentMode': 'YEARLY',
          'installmentPremium': 4300,
          'annualPremium': 4300,
          'nominees': [],
        },
      });
    }
    if (options.method == 'GET' && p == '/proposals/4') {
      pathsCalled.add('GET /proposals/4');
      return _json({
        'success': true,
        'data': {
          'id': 4,
          'proposalNumber': 'PR000004',
          'status': 'APPROVED',
          'proposerId': 7,
          'proposerName': 'Aarav Sharma',
          'proposerDob': '1996-01-01',
          'proposerGender': 'MALE',
          'proposerMobile': '9876543210',
          'proposerEmail': 'aarav@demo.in',
          'proposerPan': 'ABCDE1234F',
          'proposerAddress': 'Pune',
          'proposerOccupation': 'Engineer',
          'proposerTobacco': 0,
          'planName': 'Secure Endowment',
          'sumAssured': 1000000,
          'termYears': 20,
          'paymentMode': 'YEARLY',
          'installmentPremium': 4300,
          'annualPremium': 4300,
          'firstReceipt': {'id': 1, 'receiptNumber': 'RC000001'},
          'nominees': [],
        },
      });
    }
    if (options.method == 'POST' && p == '/receipts') {
      pathsCalled.add('POST /receipts');
      return _json({
        'success': true,
        'data': {
          'id': 9,
          'policyId': 1,
          'policyNumber': 'LI000001',
          'receiptNumber': 'RC000009',
          'receiptType': 'PREMIUM',
          'paymentMethod': 'UPI',
          'referenceNumber': 'UPI999888',
          'amount': 8600,
          'receiptDate': '2026-12-16',
        },
      });
    }
    if (options.method == 'POST' && p == '/claims') {
      pathsCalled.add('POST /claims');
      return _json({
        'success': true,
        'data': {
          'id': 5,
          'policyId': 1,
          'claimNumber': 'CL000005',
          'policyNumber': 'LI000001',
          'status': 'REGISTERED',
          'dateOfDeath': '2026-12-10',
          'causeCategory': 'NATURAL',
          'causeOfDeath': 'Natural cardiac event',
          'isEarlyClaim': false,
          'grossAmount': 1225000,
          'loanDeducted': 110000,
          'netPayable': 1115000,
          'documents': [
            'Claim form',
            'Death certificate',
            'Policy document',
            'Nominee identity and bank proof',
          ],
        },
      });
    }
    return super.fetch(options, requestStream, cancelFuture);
  }
}
