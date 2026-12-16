import '../../../core/utils/formatters.dart';

class DueInstallmentItem {
  final int id;
  final int policyId;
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
      policyNumber: json['policyNumber']?.toString() ?? '',
      proposerName: json['proposerName']?.toString() ?? '',
      proposerMobile: json['proposerMobile']?.toString(),
      planName: json['planName']?.toString() ?? '',
      paymentMode: json['paymentMode']?.toString() ?? 'YEARLY',
      agentName: json['agentName']?.toString() ?? '',
      dueDate: json['dueDate']?.toString() ?? '',
      amount: NbFormatters.toDouble(json['amount']),
      status: json['status']?.toString() ?? 'UNPAID',
      daysOverdue: NbFormatters.toInt(json['daysOverdue']),
      lapseRisk: json['lapseRisk']?.toString() ?? 'NONE',
    );
  }
}
