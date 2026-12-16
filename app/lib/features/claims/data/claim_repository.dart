import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_providers.dart';
import '../../../core/utils/formatters.dart';
import '../../proposals/data/proposal_models.dart';
import 'claim_models.dart';

class ClaimRepository {
  final ApiClient _api;

  ClaimRepository(this._api);

  Future<List<String>> getRequiredDocuments({String? causeCategory}) {
    return _api.get<List<String>>(
      '/claims/documents',
      queryParameters: {
        if (causeCategory != null && causeCategory.isNotEmpty)
          'causeCategory': causeCategory,
      },
      parser: (d) {
        final list = d is Map && d['documents'] is List
            ? d['documents'] as List
            : (d is Map && d['items'] is List
                ? d['items'] as List
                : (d is List ? d : const []));
        return list.map((e) {
          if (e is Map) {
            return (e['name'] ?? e['label'] ?? e['title'] ?? e.toString())
                .toString();
          }
          return e.toString();
        }).toList();
      },
    );
  }

  Future<PagedResult<DeathClaimItem>> listClaims({
    int page = 1,
    int limit = 20,
    String? status,
  }) {
    return _api.get<PagedResult<DeathClaimItem>>(
      '/claims',
      queryParameters: {
        'page': page,
        'limit': limit,
        if (status != null && status.isNotEmpty) 'status': status,
      },
      parser: (d) {
        final map = Map<String, dynamic>.from(d as Map);
        final list = (map['items'] as List? ?? const [])
            .whereType<Map>()
            .map((e) => DeathClaimItem.fromJson(Map<String, dynamic>.from(e)))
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

  Future<DeathClaimItem> getClaim(int id) {
    return _api.get<DeathClaimItem>(
      '/claims/$id',
      parser: (d) => DeathClaimItem.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<DeathClaimItem> registerClaim({
    required int policyId,
    required String dateOfDeath,
    required String causeCategory,
    required String causeOfDeath,
  }) {
    return _api.post<DeathClaimItem>(
      '/claims',
      data: {
        'policyId': policyId,
        'dateOfDeath': dateOfDeath,
        'causeCategory': causeCategory,
        'causeOfDeath': causeOfDeath.trim(),
      },
      parser: (d) => DeathClaimItem.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }
}

final claimRepositoryProvider = Provider<ClaimRepository>((ref) {
  return ClaimRepository(ref.watch(apiClientProvider));
});
