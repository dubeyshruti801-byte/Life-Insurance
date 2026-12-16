import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:life_insurance_app/core/network/api_client.dart';
import 'package:life_insurance_app/core/network/api_exception.dart';
import 'package:life_insurance_app/core/network/api_providers.dart';
import 'package:life_insurance_app/core/network/token_storage.dart';
import 'package:life_insurance_app/core/theme/nb_theme.dart';
import 'package:life_insurance_app/features/auth/data/auth_models.dart';
import 'package:life_insurance_app/features/auth/providers/auth_provider.dart';
import 'package:life_insurance_app/features/home/screens/agent_home_screen.dart';
import 'package:life_insurance_app/features/home/screens/customer_home_screen.dart';
import 'package:life_insurance_app/features/home/screens/more_screen.dart';
import 'package:life_insurance_app/features/payments/data/payment_models.dart';
import 'package:life_insurance_app/features/payments/screens/due_list_screen.dart';
import 'package:life_insurance_app/features/payments/screens/record_payment_screen.dart';
import 'package:life_insurance_app/features/policies/screens/policy_receipts_screen.dart';
import 'package:life_insurance_app/features/reports/screens/agent_reports_screen.dart';
import 'package:life_insurance_app/shared/widgets/nb_widgets.dart';

class _MemStorage extends TokenStorage {
  String? _token = 'tok-parity';
  @override
  Future<String?> readToken() async => _token;
  @override
  Future<void> saveToken(String token) async => _token = token;
  @override
  Future<void> clearToken() async => _token = null;
}

class _ParityAdapter implements HttpClientAdapter {
  final List<String> calls = [];
  Map<String, dynamic>? lastReceiptPayload;
  String? lastDueSearchQuery;
  String? lastReceiptSearchQuery;
  String? lastReceiptTypeQuery;
  bool failCsvWith400 = false;

  @override
  void close({bool force = false}) {}

  ResponseBody _json(dynamic body, [int status = 200]) {
    return ResponseBody.fromString(
      jsonEncode(body),
      status,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  ResponseBody _text(String body, [int status = 200]) {
    return ResponseBody.fromString(
      body,
      status,
      headers: {
        Headers.contentTypeHeader: ['text/csv; charset=utf-8'],
      },
    );
  }

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final p = options.uri.path.replaceFirst('/api/v1', '');
    calls.add('${options.method} $p');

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

    if (p == '/dashboard/summary') {
      return _json({
        'success': true,
        'data': {
          'month': '2026-12',
          'policiesIssued': 4,
          'premiumCollected': 25800,
          'installmentsOverdue': 3,
          'policiesLapsed': 1,
          'openClaims': 1,
          'loanOutstanding': 55000,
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
              'pan': 'ABXXXXX34F',
            },
          ],
          'total': 8,
          'page': 1,
          'limit': 1,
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
          'total': 12,
          'page': 1,
          'limit': 1,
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
              'proposer': {
                'id': 1,
                'fullName': 'Aarav Sharma',
                'mobile': '9876543210',
              },
              'nextDue': {'dueDate': '2026-12-01', 'amount': 4300},
              'yearsPaid': 5,
            },
          ],
          'total': 1,
          'page': 1,
          'limit': 50,
        },
      });
    }

    if (p == '/policies/1/schedule') {
      return _json({
        'success': true,
        'data': [
          {
            'id': 10,
            'installmentNumber': 5,
            'dueDate': '2025-12-01',
            'amount': 4300,
            'status': 'PAID',
            'paidDate': '2025-12-01',
          },
          {
            'id': 11,
            'installmentNumber': 6,
            'dueDate': '2026-12-01',
            'amount': 4300,
            'status': 'DUE',
          },
          {
            'id': 12,
            'installmentNumber': 7,
            'dueDate': '2027-12-01',
            'amount': 4550,
            'status': 'DUE',
          },
        ],
      });
    }

    if (p == '/loans') {
      return _json({'success': true, 'data': {'items': []}});
    }

    if (p == '/installments') {
      lastDueSearchQuery = options.queryParameters['search']?.toString();
      return _json({
        'success': true,
        'data': {
          'items': [
            {
              'id': 11,
              'policyId': 1,
              'installmentNumber': 6,
              'policyNumber': 'LI000001',
              'proposerName': 'Aarav Sharma',
              'proposerMobile': '9876543210',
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
          'total': 3,
          'page': 1,
          'limit': 20,
        },
      });
    }

    if (p == '/receipts' && options.method == 'GET') {
      lastReceiptSearchQuery = options.queryParameters['search']?.toString();
      lastReceiptTypeQuery = options.queryParameters['receiptType']?.toString();
      return _json({
        'success': true,
        'data': {
          'items': [
            {
              'id': 1,
              'policyId': 1,
              'policyNumber': 'LI000001',
              'receiptNumber': 'RC000001',
              'receiptType': 'RENEWAL',
              'paymentMethod': 'UPI',
              'referenceNumber': 'UPI777',
              'amount': 4300,
              'receiptDate': '2026-12-10',
            },
          ],
          'total': 1,
          'page': 1,
          'limit': 20,
        },
      });
    }

    if (p == '/policies/1/receipts') {
      return _json({
        'success': true,
        'data': [
          {
            'id': 1,
            'policyId': 1,
            'policyNumber': 'LI000001',
            'receiptNumber': 'RC000001',
            'receiptType': 'RENEWAL',
            'paymentMethod': 'UPI',
            'referenceNumber': 'UPI777',
            'amount': 4300,
            'receiptDate': '2026-12-10',
          },
        ],
      });
    }

    if (p == '/receipts/1' && options.method == 'GET') {
      return _json({
        'success': true,
        'data': {
          'id': 1,
          'policyId': 1,
          'policyNumber': 'LI000001',
          'proposerName': 'Aarav Sharma',
          'createdByName': 'Agent One',
          'receiptNumber': 'RC000001',
          'receiptType': 'RENEWAL',
          'paymentMethod': 'UPI',
          'referenceNumber': 'UPI777',
          'amount': 4300,
          'receiptDate': '2026-12-10',
          'allocations': [
            {
              'id': 10,
              'installmentNumber': 5,
              'dueDate': '2025-12-01',
              'amount': 4300,
              'status': 'PAID',
              'paidDate': '2025-12-01',
            },
          ],
        },
      });
    }

    if (p == '/receipts' && options.method == 'POST') {
      if (options.data is Map) {
        lastReceiptPayload = Map<String, dynamic>.from(options.data as Map);
      }
      return _json({
        'success': true,
        'data': {
          'id': 99,
          'policyId': 1,
          'policyNumber': 'LI000001',
          'receiptNumber': 'RC000099',
          'receiptType': 'RENEWAL',
          'paymentMethod': 'UPI',
          'referenceNumber': 'UPI999',
          'amount': 8850,
          'receiptDate': '2026-12-16',
        },
      }, 201);
    }

    if (p == '/reports/premiumDue') {
      return _json({
        'success': true,
        'data': {
          'columns': [
            {'key': 'policyNumber', 'label': 'Policy #', 'type': 'text'},
            {'key': 'amount', 'label': 'Amount', 'type': 'money'},
          ],
          'rows': [
            {'policyNumber': 'LI000001', 'amount': 4300},
          ],
          'totals': {'count': 1, 'amount': 4300},
        },
      });
    }

    if (p == '/reports/premiumDue/export') {
      if (failCsvWith400) {
        return ResponseBody.fromString(
          jsonEncode({
            'success': false,
            'error': {
              'code': 'VALIDATION_ERROR',
              'message': 'Invalid date range.',
            },
          }),
          400,
          headers: {
            Headers.contentTypeHeader: ['application/json'],
          },
        );
      }
      return _text('policyNumber,amount\nLI000001,4300.00\nLI000002,8600.00\n');
    }

    return _json({'success': true, 'data': {}});
  }
}

Widget _wrapScreen(
  Widget child,
  _ParityAdapter adapter, {
  required AuthUser user,
  Size size = const Size(360, 800),
}) {
  final storage = _MemStorage();
  final dio = Dio(BaseOptions(baseUrl: 'http://localhost:4000/api/v1'))
    ..httpClientAdapter = adapter;
  final client = ApiClient(tokenStorage: storage, dio: dio);
  return ProviderScope(
    key: UniqueKey(),
    overrides: [
      tokenStorageProvider.overrideWithValue(storage),
      apiClientProvider.overrideWithValue(client),
      authProvider.overrideWith(
        () => _SeededAuthNotifier(AuthState(initialized: true, user: user)),
      ),
    ],
    child: MediaQuery(
      data: MediaQueryData(size: size, disableAnimations: true),
      child: MaterialApp(
        theme: buildNbTheme(),
        home: child,
      ),
    ),
  );
}

class _SeededAuthNotifier extends AuthNotifier {
  final AuthState initial;
  _SeededAuthNotifier(this.initial);

  @override
  AuthState build() => initial;
}

void main() {
  GoogleFonts.config.allowRuntimeFetching = false;

  const customer = AuthUser(
    id: 2,
    fullName: 'Aarav Sharma',
    email: 'customer1@demo.in',
    roleRaw: 'CUSTOMER',
  );
  const agent = AuthUser(
    id: 3,
    fullName: 'Agent One',
    email: 'agent1@demo.in',
    roleRaw: 'AGENT',
  );

  test('Payment models parse installmentNumber and ReceiptDetail allocations', () {
    final due = DueInstallmentItem.fromJson({
      'id': 11,
      'policyId': 1,
      'installmentNumber': 6,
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
    });
    expect(due.installmentNumber, 6);

    final detail = ReceiptDetail.fromJson({
      'id': 1,
      'policyId': 1,
      'policyNumber': 'LI000001',
      'proposerName': 'Aarav Sharma',
      'createdByName': 'Cashier One',
      'receiptNumber': 'RC000001',
      'receiptType': 'RENEWAL',
      'paymentMethod': 'UPI',
      'amount': 4300,
      'receiptDate': '2026-12-10',
      'reversesReceiptId': null,
      'reversedById': 9,
      'reversedByNumber': 'RC000009',
      'allocations': [
        {
          'id': 10,
          'installmentNumber': 5,
          'dueDate': '2025-12-01',
          'amount': 4300,
          'status': 'DUE',
        },
      ],
    });
    expect(detail.proposerName, 'Aarav Sharma');
    expect(detail.createdByName, 'Cashier One');
    expect(detail.reversedByNumber, 'RC000009');
    expect(detail.allocations.length, 1);
    expect(detail.allocations.first.installmentNumber, 5);
  });

  test('ApiClient.getText returns CSV text and decodes JSON error strings cleanly', () async {
    final adapter = _ParityAdapter();
    final dio = Dio(BaseOptions(baseUrl: 'http://localhost:4000/api/v1'))
      ..httpClientAdapter = adapter;
    final client = ApiClient(tokenStorage: _MemStorage(), dio: dio);

    final csv = await client.getText('/reports/premiumDue/export');
    expect(csv, contains('LI000001,4300.00'));

    adapter.failCsvWith400 = true;
    expect(
      () => client.getText('/reports/premiumDue/export'),
      throwsA(
        predicate<ApiException>(
          (e) => e.statusCode == 400 && e.message == 'Invalid date range.',
        ),
      ),
    );
  });

  testWidgets(
      'AgentHome & CustomerHome display Customer/Proposal/Due KPIs & upcoming dues at 360px & 1440px',
      (tester) async {
    final adapter = _ParityAdapter();

    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    await tester.pumpWidget(
      _wrapScreen(
        const Scaffold(body: CustomerHomeScreen()),
        adapter,
        user: customer,
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Due instalments'), findsOneWidget);
    expect(find.text('3'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(
      _wrapScreen(
        const Scaffold(body: AgentHomeScreen()),
        adapter,
        user: agent,
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('My customers'), findsOneWidget);
    expect(find.text('8'), findsOneWidget);
    expect(find.text('My proposals'), findsOneWidget);
    expect(find.text('12'), findsOneWidget);
    expect(find.text('Upcoming customer dues'), findsOneWidget);
    expect(find.text('LI000001 · Aarav Sharma'), findsOneWidget);
    expect(find.textContaining('15d overdue'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.binding.setSurfaceSize(const Size(1440, 900));
    await tester.pumpWidget(
      _wrapScreen(
        const Scaffold(body: AgentHomeScreen()),
        adapter,
        user: agent,
        size: const Size(1440, 900),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Upcoming customer dues'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
      'DueListScreen supports search, listed total, Agent Receipts segment, and ReceiptDetailSheet',
      (tester) async {
    final adapter = _ParityAdapter();
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    await tester.pumpWidget(
      _wrapScreen(
        const Scaffold(body: DueListScreen(embedded: true, showReceiptsSegment: true)),
        adapter,
        user: agent,
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Due instalments'), findsOneWidget);
    expect(find.text('Receipts'), findsOneWidget);
    expect(find.text('Showing 1 of 3'), findsOneWidget);
    expect(find.text('Total: ₹4,300.00'), findsOneWidget);
    expect(find.textContaining('Instalment #6'), findsOneWidget);

    await tester.enterText(find.byType(TextFormField).first, 'LI000001');
    await tester.testTextInput.receiveAction(TextInputAction.search);
    await tester.pumpAndSettle();
    expect(adapter.lastDueSearchQuery, 'LI000001');

    // Switch to Agent Receipts tab and open Receipt Detail Sheet
    await tester.tap(find.text('Receipts'));
    await tester.pumpAndSettle();
    expect(find.text('RC000001'), findsOneWidget);

    await tester.tap(find.text('View details'));
    await tester.pumpAndSettle();
    expect(adapter.calls, contains('GET /receipts/1'));
    expect(find.text('Allocated instalments'), findsOneWidget);
    expect(find.text('Instalment #5'), findsOneWidget);
    expect(find.text('Cashier One'), findsNothing);
    expect(find.text('Agent One'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
      'PolicyReceiptsScreen opens ReceiptDetailSheet & MoreScreen displays Receipts button',
      (tester) async {
    final adapter = _ParityAdapter();
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    await tester.pumpWidget(
      _wrapScreen(
        const PolicyReceiptsScreen(policyId: 1),
        adapter,
        user: customer,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('View details'));
    await tester.pumpAndSettle();
    expect(find.text('Allocated instalments'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(
      _wrapScreen(
        const Scaffold(body: MoreScreen()),
        adapter,
        user: agent,
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Receipts (FR-12/13)'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
      'RecordPaymentScreen loads DUE schedule rows, shows exact breakdown sum, and submits exact total',
      (tester) async {
    final adapter = _ParityAdapter();
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    await tester.pumpWidget(
      _wrapScreen(
        const RecordPaymentScreen(initialPolicyId: 1),
        adapter,
        user: agent,
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('1 of 2 due instalments'), findsOneWidget);
    expect(find.text('Instalments being settled'), findsOneWidget);
    expect(find.text('Instalment #6'), findsOneWidget);
    expect(find.text('₹4,300.00'), findsWidgets);

    // Increment to 2 due instalments -> sums 4300 + 4550 = 8850 (not 2*4300)
    await tester.tap(find.text('+'));
    await tester.pumpAndSettle();
    expect(find.text('2 of 2 due instalments'), findsOneWidget);
    expect(find.text('Instalment #7'), findsOneWidget);
    expect(find.text('₹8,850.00'), findsOneWidget);

    await tester.enterText(find.byType(TextFormField).first, 'UPI999');
    final submitBtn = find.widgetWithText(NbButton, 'Record payment');
    await tester.ensureVisible(submitBtn);
    await tester.tap(submitBtn);
    await tester.pumpAndSettle();

    expect(adapter.lastReceiptPayload?['amount'], 8850.0);
    expect(adapter.lastReceiptPayload?['installmentCount'], 2);
    expect(find.text('Payment recorded'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('AgentReportsScreen exports CSV via GET /reports/:type/export',
      (tester) async {
    final adapter = _ParityAdapter();
    String? copiedClipboard;
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async {
        if (call.method == 'Clipboard.setData') {
          final args = call.arguments as Map<dynamic, dynamic>;
          copiedClipboard = args['text']?.toString();
        }
        return null;
      },
    );
    addTearDown(() => tester.binding.defaultBinaryMessenger
        .setMockMethodCallHandler(SystemChannels.platform, null));

    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    await tester.pumpWidget(
      _wrapScreen(
        const AgentReportsScreen(),
        adapter,
        user: agent,
      ),
    );
    await tester.pumpAndSettle();

    final exportBtn = find.text('Export CSV');
    expect(exportBtn, findsOneWidget);
    await tester.tap(exportBtn);
    await tester.pumpAndSettle();

    expect(adapter.calls, contains('GET /reports/premiumDue/export'));
    expect(copiedClipboard, contains('LI000001,4300.00'));
    expect(find.text('premiumDue_report.csv CSV (2 rows) copied to clipboard'),
        findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
