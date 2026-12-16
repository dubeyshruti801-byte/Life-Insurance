import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_providers.dart';
import 'quote_models.dart';

class QuoteRepository {
  final ApiClient _api;

  QuoteRepository(this._api);

  Future<List<InsurancePlan>> getPlans({bool isPublic = false}) {
    return _api.get<List<InsurancePlan>>(
      isPublic ? '/plans/public' : '/plans',
      parser: (d) {
        final list = d is Map && d['items'] is List
            ? d['items'] as List
            : (d is List ? d : const []);
        return list
            .whereType<Map>()
            .map((e) => InsurancePlan.fromJson(Map<String, dynamic>.from(e)))
            .where((p) => p.isActive)
            .toList();
      },
    );
  }

  Future<QuoteResult> calculateQuote({
    required int planId,
    required String dateOfBirth,
    required double sumAssured,
    required int termYears,
    required String paymentMode,
    required bool tobaccoUse,
    bool isPublic = false,
  }) {
    return _api.post<QuoteResult>(
      isPublic ? '/quotes/public' : '/quotes',
      data: {
        'planId': planId,
        'dateOfBirth': dateOfBirth,
        'sumAssured': sumAssured,
        'termYears': termYears,
        'paymentMode': paymentMode,
        'tobaccoUse': tobaccoUse,
      },
      parser: (d) => QuoteResult.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }
}

final quoteRepositoryProvider = Provider<QuoteRepository>((ref) {
  return QuoteRepository(ref.watch(apiClientProvider));
});

final plansProvider = FutureProvider.autoDispose<List<InsurancePlan>>((ref) {
  return ref.watch(quoteRepositoryProvider).getPlans();
});

final publicPlansProvider =
    FutureProvider.autoDispose<List<InsurancePlan>>((ref) {
  return ref.watch(quoteRepositoryProvider).getPlans(isPublic: true);
});
