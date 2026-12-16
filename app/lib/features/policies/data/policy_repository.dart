import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_providers.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_timeline.dart';
import '../../proposals/data/proposal_models.dart';
import 'policy_models.dart';

class PolicyRepository {
  final ApiClient _api;

  PolicyRepository(this._api);

  Future<PagedResult<PolicySummary>> listPolicies({
    int page = 1,
    int limit = 20,
    String search = '',
    String? status,
    int? planId,
  }) {
    return _api.get<PagedResult<PolicySummary>>(
      '/policies',
      queryParameters: {
        'page': page,
        'limit': limit,
        if (search.trim().isNotEmpty) 'search': search.trim(),
        if (status != null && status.isNotEmpty) 'status': status,
        'planId': ?planId,
      },
      parser: (d) {
        final map = Map<String, dynamic>.from(d as Map);
        final list = (map['items'] as List? ?? const [])
            .whereType<Map>()
            .map((e) => PolicySummary.fromJson(Map<String, dynamic>.from(e)))
            .toList();
        return PagedResult(
          items: list,
          total: NbFormatters.toInt(map['total'], fallback: list.length),
          page: NbFormatters.toInt(map['page'], fallback: page),
          limit: NbFormatters.toInt(map['limit'], fallback: limit),
        );
      },
    );
  }

  Future<PolicySummary> getPolicy(int policyId) {
    return _api.get<PolicySummary>(
      '/policies/$policyId',
      parser: (d) => PolicySummary.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<List<ScheduleInstallment>> getSchedule(int policyId) {
    return _api.get<List<ScheduleInstallment>>(
      '/policies/$policyId/schedule',
      parser: (d) {
        final list = d is Map && d['items'] is List
            ? d['items'] as List
            : (d is List ? d : const []);
        return list
            .whereType<Map>()
            .map((e) =>
                ScheduleInstallment.fromJson(Map<String, dynamic>.from(e)))
            .toList();
      },
    );
  }

  Future<List<ReceiptItem>> getPolicyReceipts(int policyId) {
    return _api.get<List<ReceiptItem>>(
      '/policies/$policyId/receipts',
      parser: (d) {
        final list = d is Map && d['items'] is List
            ? d['items'] as List
            : (d is List ? d : const []);
        return list
            .whereType<Map>()
            .map((e) => ReceiptItem.fromJson(Map<String, dynamic>.from(e)))
            .toList();
      },
    );
  }

  Future<RevivalQuote> getRevivalQuote(int policyId) {
    return _api.get<RevivalQuote>(
      '/revivals/quote/$policyId',
      parser: (d) => RevivalQuote.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<List<RevivalRequestItem>> listRevivals(int policyId) {
    return _api.get<List<RevivalRequestItem>>(
      '/revivals',
      queryParameters: {'policyId': policyId},
      parser: (d) {
        final list = d is Map && d['items'] is List
            ? d['items'] as List
            : (d is List ? d : const []);
        return list
            .whereType<Map>()
            .map((e) =>
                RevivalRequestItem.fromJson(Map<String, dynamic>.from(e)))
            .where((r) => r.policyId == policyId || r.policyId == 0)
            .toList();
      },
    );
  }

  Future<RevivalRequestItem> requestRevival({
    required int policyId,
    required bool healthDeclarationAccepted,
    String? healthDeclarationText,
  }) {
    return _api.post<RevivalRequestItem>(
      '/revivals',
      data: {
        'policyId': policyId,
        'healthDeclarationAccepted': healthDeclarationAccepted,
        if (healthDeclarationText != null &&
            healthDeclarationText.trim().isNotEmpty) ...{
          'healthDeclaration': healthDeclarationText.trim(),
          'healthDeclarationText': healthDeclarationText.trim(),
        },
      },
      parser: (d) =>
          RevivalRequestItem.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<List<NbTimelineItem>> getTimeline(int policyId) {
    return _api.get<List<NbTimelineItem>>(
      '/timeline/$policyId',
      parser: (d) {
        final list = d is Map && d['items'] is List
            ? d['items'] as List
            : (d is List ? d : const []);
        return list
            .whereType<Map>()
            .map((e) => NbTimelineItem.fromJson(Map<String, dynamic>.from(e)))
            .toList();
      },
    );
  }

  Future<MaturityValueResult> getMaturityValue(
    int policyId, {
    String? asOnDate,
  }) {
    return _api.get<MaturityValueResult>(
      '/maturity/$policyId',
      queryParameters: {
        if (asOnDate != null && asOnDate.isNotEmpty) 'asOnDate': asOnDate,
      },
      parser: (d) =>
          MaturityValueResult.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<SurrenderValueResult> getSurrenderValue(int policyId) {
    return _api.get<SurrenderValueResult>(
      '/surrenders/value/$policyId',
      parser: (d) =>
          SurrenderValueResult.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<List<SurrenderRequestItem>> listSurrenders(int policyId) {
    return _api.get<List<SurrenderRequestItem>>(
      '/surrenders',
      queryParameters: {'policyId': policyId},
      parser: (d) {
        final list = d is Map && d['items'] is List
            ? d['items'] as List
            : (d is List ? d : const []);
        return list
            .whereType<Map>()
            .map((e) =>
                SurrenderRequestItem.fromJson(Map<String, dynamic>.from(e)))
            .where((r) => r.policyId == policyId || r.policyId == 0)
            .toList();
      },
    );
  }

  Future<SurrenderRequestItem> requestSurrender(int policyId) {
    return _api.post<SurrenderRequestItem>(
      '/surrenders',
      data: {'policyId': policyId},
      parser: (d) =>
          SurrenderRequestItem.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<LoanEligibility> getLoanEligibility(int policyId) {
    return _api.get<LoanEligibility>(
      '/loans/eligibility/$policyId',
      parser: (d) =>
          LoanEligibility.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<List<LoanDetail>> listLoans({int? policyId}) {
    return _api.get<List<LoanDetail>>(
      '/loans',
      queryParameters: {
        'policyId': ?policyId,
      },
      parser: (d) {
        final list = d is Map && d['items'] is List
            ? d['items'] as List
            : (d is List ? d : const []);
        return list
            .whereType<Map>()
            .map((e) => LoanDetail.fromJson(Map<String, dynamic>.from(e)))
            .where((l) => policyId == null || l.policyId == policyId)
            .toList();
      },
    );
  }

  Future<LoanDetail> getLoanDetail(int loanId) {
    return _api.get<LoanDetail>(
      '/loans/$loanId',
      parser: (d) => LoanDetail.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<LoanDetail> requestLoan({
    required int policyId,
    required double amount,
  }) {
    return _api.post<LoanDetail>(
      '/loans',
      data: {'policyId': policyId, 'amount': amount},
      parser: (d) => LoanDetail.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<LoanDetail> repayLoan({
    required int loanId,
    required double amount,
    required String paymentMethod,
    required String referenceNumber,
  }) {
    return _api.post<LoanDetail>(
      '/loans/$loanId/repayments',
      data: {
        'amount': amount,
        'paymentMethod': paymentMethod,
        'referenceNumber': referenceNumber.trim(),
      },
      parser: (d) => LoanDetail.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }
}

final policyRepositoryProvider = Provider<PolicyRepository>((ref) {
  return PolicyRepository(ref.watch(apiClientProvider));
});
