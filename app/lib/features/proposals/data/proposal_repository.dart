import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_providers.dart';
import '../../../core/utils/formatters.dart';
import 'proposal_models.dart';

class ProposalRepository {
  final ApiClient _api;

  ProposalRepository(this._api);

  Future<PagedResult<ProposerSummary>> listProposers({
    int page = 1,
    int limit = 20,
    String search = '',
  }) {
    return _api.get<PagedResult<ProposerSummary>>(
      '/proposers',
      queryParameters: {
        'page': page,
        'limit': limit,
        if (search.trim().isNotEmpty) 'search': search.trim(),
      },
      parser: (d) {
        final map = Map<String, dynamic>.from(d as Map);
        final list = (map['items'] as List? ?? const [])
            .whereType<Map>()
            .map((e) => ProposerSummary.fromJson(Map<String, dynamic>.from(e)))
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

  Future<PagedResult<ProposalSummary>> listProposals({
    int page = 1,
    int limit = 20,
    String search = '',
    String? status,
  }) {
    return _api.get<PagedResult<ProposalSummary>>(
      '/proposals',
      queryParameters: {
        'page': page,
        'limit': limit,
        if (search.trim().isNotEmpty) 'search': search.trim(),
        if (status != null && status.isNotEmpty) 'status': status,
      },
      parser: (d) {
        final map = Map<String, dynamic>.from(d as Map);
        final list = (map['items'] as List? ?? const [])
            .whereType<Map>()
            .map((e) => ProposalSummary.fromJson(Map<String, dynamic>.from(e)))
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

  Future<ProposalDetail> getProposal(int id) {
    return _api.get<ProposalDetail>(
      '/proposals/$id',
      parser: (d) => ProposalDetail.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<ProposalSummary> createProposal(Map<String, dynamic> payload) {
    return _api.post<ProposalSummary>(
      '/proposals',
      data: payload,
      parser: (d) =>
          ProposalSummary.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }
}

final proposalRepositoryProvider = Provider<ProposalRepository>((ref) {
  return ProposalRepository(ref.watch(apiClientProvider));
});
