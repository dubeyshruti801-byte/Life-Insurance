import 'dart:convert';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:life_insurance_app/core/network/api_client.dart';
import 'package:life_insurance_app/core/network/api_exception.dart';
import 'package:life_insurance_app/core/network/token_storage.dart';
import 'package:life_insurance_app/core/utils/formatters.dart';
import 'package:life_insurance_app/features/auth/data/auth_models.dart';
import 'package:life_insurance_app/features/auth/data/auth_repository.dart';
import 'package:life_insurance_app/features/claims/data/claim_models.dart';
import 'package:life_insurance_app/features/policies/data/policy_models.dart';
import 'package:life_insurance_app/features/proposals/data/proposal_models.dart';
import 'package:life_insurance_app/features/quote/data/quote_models.dart';
import 'package:life_insurance_app/features/reports/data/report_models.dart';
import 'package:life_insurance_app/shared/widgets/nb_report_list.dart';

class _FailingSecureStorage extends FlutterSecureStorage {
  @override
  Future<String?> read({
    required String key,
    AppleOptions? iOptions,
    AndroidOptions? aOptions,
    LinuxOptions? lOptions,
    WebOptions? webOptions,
    AppleOptions? mOptions,
    WindowsOptions? wOptions,
  }) async {
    throw StateError('crypto.subtle unavailable over plain HTTP');
  }

  @override
  Future<void> write({
    required String key,
    required String? value,
    AppleOptions? iOptions,
    AndroidOptions? aOptions,
    LinuxOptions? lOptions,
    WebOptions? webOptions,
    AppleOptions? mOptions,
    WindowsOptions? wOptions,
  }) async {
    throw StateError('crypto.subtle unavailable over plain HTTP');
  }

  @override
  Future<void> delete({
    required String key,
    AppleOptions? iOptions,
    AndroidOptions? aOptions,
    LinuxOptions? lOptions,
    WebOptions? webOptions,
    AppleOptions? mOptions,
    WindowsOptions? wOptions,
  }) async {
    throw StateError('crypto.subtle unavailable over plain HTTP');
  }
}

class _InMemoryTokenStorage extends TokenStorage {
  String? _token;
  bool _seen = false;

  _InMemoryTokenStorage([this._token]);

  @override
  Future<String?> readToken() async => _token;

  @override
  Future<void> saveToken(String token) async => _token = token;

  @override
  Future<void> clearToken() async => _token = null;

  @override
  Future<bool> hasSeenOnboarding() async => _seen;

  @override
  Future<void> markOnboardingSeen() async => _seen = true;
}

class _StubAdapter implements HttpClientAdapter {
  final ResponseBody Function(RequestOptions options) handler;
  RequestOptions? lastRequest;

  _StubAdapter(this.handler);

  @override
  void close({bool force = false}) {}

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    lastRequest = options;
    return handler(options);
  }
}

void main() {
  group('NbFormatters & Indian currency', () {
    test('formats en_IN currency accurately', () {
      expect(NbFormatters.inr(1000000), '₹10,00,000.00');
      expect(NbFormatters.inr(379.83), '₹379.83');
      expect(NbFormatters.inr(137812.5), '₹1,37,812.50');
      expect(NbFormatters.inr(110250), '₹1,10,250.00');
      expect(NbFormatters.maskPan('ABCDE1234F'), 'ABXXXXX34F');
    });
  });

  group('AuthUser role isolation', () {
    test('permits CUSTOMER/CU and AGENT/AG and blocks staff roles', () {
      expect(
        AuthUser.fromJson({'id': 1, 'role': 'CUSTOMER'}).isAllowedOnMobile,
        isTrue,
      );
      expect(
        AuthUser.fromJson({'id': 2, 'role': 'AGENT'}).isAgent,
        isTrue,
      );
      expect(
        AuthUser.fromJson({'id': 3, 'role': 'CU'}).isCustomer,
        isTrue,
      );
      for (final staff in ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER']) {
        final u = AuthUser.fromJson({'id': 9, 'role': staff});
        expect(u.isAllowedOnMobile, isFalse);
      }
    });
  });

  group('ApiClient envelope & error handling', () {
    test('attaches Bearer token and unwraps success envelope', () async {
      final storage = _InMemoryTokenStorage('secret_tok');
      final dio = Dio(BaseOptions(baseUrl: 'http://localhost:4000/api/v1'));
      final adapter = _StubAdapter((req) {
        return ResponseBody.fromString(
          jsonEncode({
            'success': true,
            'data': {
              'token': 'new_tok',
              'user': {'id': 7, 'fullName': 'Agent One', 'email': 'a@demo.in', 'role': 'AGENT'},
            },
            'message': '',
          }),
          200,
          headers: {
            Headers.contentTypeHeader: [Headers.jsonContentType],
          },
        );
      });
      dio.httpClientAdapter = adapter;
      final client = ApiClient(tokenStorage: storage, dio: dio);
      final repo = AuthRepository(client);

      final res = await repo.login(email: 'a@demo.in', password: 'pw');
      expect(adapter.lastRequest?.headers['Authorization'], 'Bearer secret_tok');
      expect(res.token, 'new_tok');
      expect(res.user.isAgent, isTrue);
    });

    test('maps 422 error fields and triggers 401 callback', () async {
      final storage = _InMemoryTokenStorage('tok');
      var unauthorizedCalled = false;
      final dio = Dio(BaseOptions(baseUrl: 'http://localhost:4000/api/v1'));
      dio.httpClientAdapter = _StubAdapter((req) {
        if (req.path.contains('/422')) {
          return ResponseBody.fromString(
            jsonEncode({
              'success': false,
              'error': {
                'code': 'VALIDATION_ERROR',
                'message': 'Nominee shares must equal 100',
                'fields': {'nominees': 'Total is 110'},
              },
            }),
            422,
            headers: {
              Headers.contentTypeHeader: [Headers.jsonContentType],
            },
          );
        }
        return ResponseBody.fromString(
          jsonEncode({
            'success': false,
            'error': {'code': 'UNAUTHORIZED', 'message': 'Session expired'},
          }),
          401,
          headers: {
            Headers.contentTypeHeader: [Headers.jsonContentType],
          },
        );
      });

      final client = ApiClient(
        tokenStorage: storage,
        dio: dio,
        onUnauthorized: () async => unauthorizedCalled = true,
      );

      await expectLater(
        () => client.post<dynamic>('/422'),
        throwsA(
          isA<ApiException>()
              .having((e) => e.isBusinessRule, 'isBusinessRule', isTrue)
              .having((e) => e.fieldError('nominees'), 'fieldError', 'Total is 110'),
        ),
      );

      await expectLater(
        () => client.get<dynamic>('/policies'),
        throwsA(isA<ApiException>().having((e) => e.isUnauthorized, '401', isTrue)),
      );
      expect(unauthorizedCalled, isTrue);
    });
  });

  group('API Response Models (AC-1, AC-6, AC-7, AC-8, FR-25, FR-26)', () {
    test('parses QuoteResult AC-1 values using starter kit installmentPremium field', () {
      final q = QuoteResult.fromJson({
        'ok': true,
        'age': 30,
        'ratePer1000': 4.5,
        'basePremium': 4500,
        'termFactor': 1.0,
        'termAdjustment': 0,
        'rebate': 200,
        'tobaccoExtra': 0,
        'annualPremium': 4300,
        'modalLoading': 0.06,
        'installmentsPerYear': 12,
        'installmentPremium': 379.83,
      });
      expect(q.annualPremium, 4300);
      expect(q.installmentAmount, 379.83);
      expect(q.breakdownSteps.length, greaterThanOrEqualTo(5));
    });

    test('parses Surrender, Revival & Loan AC-6 / AC-8 starter kit contracts', () {
      final sv = SurrenderValueResult.fromJson({
        'ok': true,
        'yearsPaid': 5,
        'gsv': 5160,
        'ssv': 137812.5,
        'factor': 0.45,
        'surrenderValue': 137812.5,
        'loanOutstanding': 0,
        'netPayable': 137812.5,
      });
      expect(sv.surrenderValue, 137812.5);
      expect(sv.breakdownSteps.length, 6);

      final rev = RevivalQuote.fromJson({
        'ok': true,
        'daysElapsed': 184,
        'healthDeclarationRequired': true,
        'arrearsAmount': 4300,
        'interestAmount': 195.09,
        'totalAmount': 4495.09,
      });
      expect(rev.total, 4495.09);
      expect(rev.daysOverdue, 184);
      expect(rev.healthDeclarationRequired, isTrue);

      final loan = LoanDetail.fromJson({
        'id': 1,
        'policyId': 2,
        'status': 'APPROVED',
        'principalRequested': 110250,
        'principalApproved': 110250,
        'principalOutstanding': 110250,
        'interestOutstanding': 1087.4,
        'disbursedDate': '2026-11-10',
        'transactions': [
          {
            'id': 1,
            'type': 'DISBURSEMENT',
            'amount': 110250,
            'principalPart': 110250,
            'interestPart': 0,
            'txnDate': '2026-11-10',
          },
        ],
      });
      expect(loan.totalOutstanding, 111337.4);
      expect(loan.transactions.first.transactionType, 'DISBURSEMENT');

      final elig = LoanEligibility.fromJson({
        'eligible': true,
        'surrenderValue': 137812.5,
        'maxLoan': 110250.0,
        'openLoanId': null,
      });
      expect(elig.maxLoan, 110250.0);
    });

    test('parses Maturity, DashboardSummary & Report contract', () {
      final mat = MaturityValueResult.fromJson({
        'asOnDate': '2046-01-01',
        'sumAssured': 1000000,
        'years': [
          {'year': 1, 'paidOnTime': true, 'bonus': 45000},
        ],
        'totalBonus': 900000,
        'terminalBonus': 50000,
        'total': 1950000,
      });
      expect(mat.total, 1950000);

      final dash = DashboardSummary.fromJson({
        'month': '2026-12',
        'policiesIssued': 4,
        'premiumCollected': 17200,
        'installmentsOverdue': 2,
        'policiesLapsed': 1,
        'openClaims': 1,
        'loanOutstanding': 110250,
      });
      expect(dash.loanOutstanding, 110250);

      final report = NbReportData.fromJson({
        'columns': [
          {'key': 'policyNumber', 'label': 'Policy', 'type': 'text'},
          {'key': 'amount', 'label': 'Amount', 'type': 'money'},
        ],
        'rows': [
          {'policyNumber': 'LI000001', 'amount': 4300},
        ],
        'totals': {'amount': 4300},
      });
      expect(report.rows.length, 1);
      expect(report.totals['amount'], 4300);

      final minor = NomineeItem(
        fullName: 'Child',
        relation: 'CHILD',
        dateOfBirth: '${DateTime.now().year - 10}-01-01',
        sharePercent: 100,
        appointeeName: 'Guardian',
        appointeeRelation: 'PARENT',
      );
      expect(minor.isMinor, isTrue);
      expect(minor.toJson()['appointeeName'], 'Guardian');

      final claim = DeathClaimItem.fromJson({
        'id': 9,
        'policyId': 1,
        'claimNumber': 'CL000009',
        'policyNumber': 'LI000001',
        'status': 'REGISTERED',
        'dateOfDeath': '2026-12-10',
        'causeCategory': 'ACCIDENT',
        'causeOfDeath': 'Road accident',
        'isEarlyClaim': false,
        'grossAmount': 1000000,
        'loanDeducted': 110000,
        'netPayable': 890000,
        'documents': ['Claim form', 'FIR', 'Post-mortem report'],
      });
      expect(claim.loanOutstanding, 110000);
      expect(claim.requiredDocuments, ['Claim form', 'FIR', 'Post-mortem report']);

      final proposalDetail = ProposalDetail.fromJson({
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
      });
      expect(proposalDetail.summary.hasFirstReceipt, isTrue);
      expect(proposalDetail.proposer?.fullName, 'Aarav Sharma');
      expect(proposalDetail.proposer?.pan, 'ABCDE1234F');
    });

    test('TokenStorage falls back to memory without throwing when secure store fails',
        () async {
      final storage = TokenStorage(_FailingSecureStorage());
      await storage.saveToken('tok-http-fallback');
      expect(await storage.readToken(), 'tok-http-fallback');
      await storage.markOnboardingSeen();
      expect(await storage.hasSeenOnboarding(), isTrue);
      await storage.clearToken();
      expect(await storage.readToken(), isNull);
    });

    test('ApiException sanitizes non-ApiException runtime objects cleanly', () {
      final ex = ApiException.fromError(
        Exception('DioConnectionError http://10.225.172.49:4000/secret'),
        fallback: 'Unable to load dashboard.',
      );
      expect(ex.message, 'Unable to load dashboard.');
      expect(ApiException.userMessage(StateError('raw internal')),
          'Something went wrong. Please try again.');
    });
  });
}
