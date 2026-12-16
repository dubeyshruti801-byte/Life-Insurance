import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_providers.dart';
import '../../../core/utils/formatters.dart';
import '../../policies/data/policy_models.dart';
import '../../proposals/data/proposal_models.dart';
import 'payment_models.dart';

class PaymentRepository {
  final ApiClient _api;

  PaymentRepository(this._api);

  Future<PagedResult<DueInstallmentItem>> listInstallments({
    int page = 1,
    int limit = 20,
    String? from,
    String? to,
    String? status,
    int? planId,
    String? mode,
    String search = '',
  }) {
    return _api.get<PagedResult<DueInstallmentItem>>(
      '/installments',
      queryParameters: {
        'page': page,
        'limit': limit,
        if (from != null && from.isNotEmpty) 'from': from,
        if (to != null && to.isNotEmpty) 'to': to,
        if (status != null && status.isNotEmpty) 'status': status,
        'planId': ?planId,
        if (mode != null && mode.isNotEmpty) 'mode': mode,
        if (search.trim().isNotEmpty) 'search': search.trim(),
      },
      parser: (d) {
        if (d is List) {
          final list = d
              .whereType<Map>()
              .map((e) =>
                  DueInstallmentItem.fromJson(Map<String, dynamic>.from(e)))
              .toList();
          return PagedResult(
            items: list,
            total: list.length,
            page: page,
            limit: limit,
          );
        }
        final map = Map<String, dynamic>.from(d as Map);
        final list = (map['items'] as List? ?? const [])
            .whereType<Map>()
            .map((e) =>
                DueInstallmentItem.fromJson(Map<String, dynamic>.from(e)))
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

  Future<PagedResult<ReceiptItem>> listReceipts({
    int page = 1,
    int limit = 20,
    String search = '',
    String? receiptType,
    String? from,
    String? to,
  }) {
    return _api.get<PagedResult<ReceiptItem>>(
      '/receipts',
      queryParameters: {
        'page': page,
        'limit': limit,
        if (search.trim().isNotEmpty) 'search': search.trim(),
        if (receiptType != null && receiptType.isNotEmpty)
          'receiptType': receiptType,
        if (from != null && from.isNotEmpty) 'from': from,
        if (to != null && to.isNotEmpty) 'to': to,
      },
      parser: (d) {
        final map = Map<String, dynamic>.from(d as Map);
        final list = (map['items'] as List? ?? const [])
            .whereType<Map>()
            .map((e) => ReceiptItem.fromJson(Map<String, dynamic>.from(e)))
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

  Future<ReceiptDetail> getReceipt(int receiptId) {
    return _api.get<ReceiptDetail>(
      '/receipts/$receiptId',
      parser: (d) =>
          ReceiptDetail.fromJson(Map<String, dynamic>.from(d as Map)),
    );
  }

  Future<ReceiptItem> recordPayment({
    required int policyId,
    required int installmentCount,
    required double amount,
    required String paymentMethod,
    String? referenceNumber,
  }) {
    return _api.post<ReceiptItem>(
      '/receipts',
      data: {
        'policyId': policyId,
        'installmentCount': installmentCount,
        'amount': amount,
        'paymentMethod': paymentMethod,
        if (referenceNumber != null && referenceNumber.trim().isNotEmpty)
          'referenceNumber': referenceNumber.trim(),
      },
      parser: (d) {
        final map = Map<String, dynamic>.from(d as Map);
        final rawReceipt = map['receipt'] is Map
            ? Map<String, dynamic>.from(map['receipt'] as Map)
            : map;
        return ReceiptItem.fromJson(rawReceipt);
      },
    );
  }
}

final paymentRepositoryProvider = Provider<PaymentRepository>((ref) {
  return PaymentRepository(ref.watch(apiClientProvider));
});
