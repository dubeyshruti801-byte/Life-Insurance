import '../../../core/utils/formatters.dart';
import '../../policies/data/policy_models.dart';

class DueInstallmentItem {
  final int id;
  final int policyId;
  final int installmentNumber;
  final String policyNumber;
  final String proposerName;
  final String? proposerMobile;
  final String planName;
  final String paymentMode;
  final String agentName;
  final String dueDate;
  final double amount;
  final String status;
  final int daysOverdue;
  final String lapseRisk; // NONE | IN_GRACE | PAST_GRACE

  const DueInstallmentItem({
    required this.id,
    required this.policyId,
    this.installmentNumber = 0,
    required this.policyNumber,
    required this.proposerName,
    this.proposerMobile,
    required this.planName,
    required this.paymentMode,
    required this.agentName,
    required this.dueDate,
    required this.amount,
    required this.status,
    required this.daysOverdue,
    required this.lapseRisk,
  });

  factory DueInstallmentItem.fromJson(Map<String, dynamic> json) {
    return DueInstallmentItem(
      id: NbFormatters.toInt(json['id']),
      policyId: NbFormatters.toInt(json['policyId']),
      installmentNumber: NbFormatters.toInt(json['installmentNumber']),
      policyNumber: json['policyNumber']?.toString() ?? '',
      proposerName: json['proposerName']?.toString() ?? '',
      proposerMobile: json['proposerMobile']?.toString(),
      planName: json['planName']?.toString() ?? '',
      paymentMode: json['paymentMode']?.toString() ?? 'YEARLY',
      agentName: json['agentName']?.toString() ?? '',
      dueDate: json['dueDate']?.toString() ?? '',
      amount: NbFormatters.toDouble(json['amount']),
      status: json['status']?.toString() ?? 'DUE',
      daysOverdue: NbFormatters.toInt(json['daysOverdue']),
      lapseRisk: json['lapseRisk']?.toString() ?? 'NONE',
    );
  }
}

class ReceiptAllocation {
  final int id;
  final int installmentNumber;
  final String dueDate;
  final double amount;
  final String status;
  final String? paidDate;

  const ReceiptAllocation({
    required this.id,
    required this.installmentNumber,
    required this.dueDate,
    required this.amount,
    required this.status,
    this.paidDate,
  });

  factory ReceiptAllocation.fromJson(Map<String, dynamic> json) {
    return ReceiptAllocation(
      id: NbFormatters.toInt(json['id']),
      installmentNumber: NbFormatters.toInt(json['installmentNumber']),
      dueDate: json['dueDate']?.toString() ?? '',
      amount: NbFormatters.toDouble(json['amount']),
      status: json['status']?.toString() ?? 'PAID',
      paidDate: json['paidDate']?.toString(),
    );
  }
}

class ReceiptDetail {
  final ReceiptItem receipt;
  final String? proposerName;
  final String? createdByName;
  final int? reversedById;
  final String? reversedByNumber;
  final String? reversesReceiptNumber;
  final List<ReceiptAllocation> allocations;

  const ReceiptDetail({
    required this.receipt,
    this.proposerName,
    this.createdByName,
    this.reversedById,
    this.reversedByNumber,
    this.reversesReceiptNumber,
    this.allocations = const [],
  });

  factory ReceiptDetail.fromJson(Map<String, dynamic> json) {
    final allocList = (json['allocations'] as List? ?? const [])
        .whereType<Map>()
        .map((e) => ReceiptAllocation.fromJson(Map<String, dynamic>.from(e)))
        .toList();
    return ReceiptDetail(
      receipt: ReceiptItem.fromJson(json),
      proposerName: json['proposerName']?.toString(),
      createdByName: json['createdByName']?.toString(),
      reversedById: json['reversedById'] != null
          ? NbFormatters.toInt(json['reversedById'])
          : null,
      reversedByNumber: json['reversedByNumber']?.toString(),
      reversesReceiptNumber: json['reversesReceiptNumber']?.toString(),
      allocations: allocList,
    );
  }
}
