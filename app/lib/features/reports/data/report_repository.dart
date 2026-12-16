import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_providers.dart';
import '../../../shared/widgets/nb_report_list.dart';
import 'report_models.dart';

class ReportRepository {
  final ApiClient _api;

  ReportRepository(this._api);

  Future<DashboardSummary> getAgentSummary({String? month}) {
    return _api.get<DashboardSummary>(
      '/dashboard/summary',
      queryParameters: {
        if (month != null && month.isNotEmpty) 'month': month,
      },
      parser: (d) =>
          DashboardSummary.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<NbReportData> getAgentReport({
    required String type, // premiumDue | lapsedRevived
    String? from,
    String? to,
    int? planId,
  }) {
    return _api.get<NbReportData>(
      '/reports/$type',
      queryParameters: {
        if (from != null && from.isNotEmpty) 'from': from,
        if (to != null && to.isNotEmpty) 'to': to,
        'planId': ?planId,
      },
      parser: (d) =>
          NbReportData.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<String> exportAgentReportCsv({
    required String type,
    String? from,
    String? to,
    int? planId,
  }) {
    return _api.getText(
      '/reports/$type/export',
      queryParameters: {
        if (from != null && from.isNotEmpty) 'from': from,
        if (to != null && to.isNotEmpty) 'to': to,
        'planId': ?planId,
      },
    );
  }
}

final reportRepositoryProvider = Provider<ReportRepository>((ref) {
  return ReportRepository(ref.watch(apiClientProvider));
});
