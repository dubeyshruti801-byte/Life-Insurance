import '../../../core/utils/formatters.dart';

class ClaimPayoutPreview {
  final int nomineeId;
  final String payeeName;
  final double sharePercent;
  final double amount;

  const ClaimPayoutPreview({
    required this.nomineeId,
    required this.payeeName,
    required this.sharePercent,
    required this.amount,
  });

  factory ClaimPayoutPreview.fromJson(Map<String, dynamic> json) {
    return ClaimPayoutPreview(
      nomineeId: NbFormatters.toInt(json['nomineeId']),
      payeeName: json['payeeName']?.toString() ?? '',
      sharePercent: NbFormatters.toDouble(json['sharePercent']),
      amount: NbFormatters.toDouble(json['amount']),
    );
  }
}

class DeathClaimItem {
  final int id;
  final int policyId;
  final String claimNumber;
  final String policyNumber;
  final String status;
  final String dateOfDeath;
  final String causeCategory;
  final String causeOfDeath;
  final bool isEarlyClaim;
  final String? stateAtDeath;
  final double grossAmount;
  final double loanOutstanding;
  final double netPayable;
  final String? decisionReason;
  final List<ClaimPayoutPreview> payoutPreview;
  final List<String> requiredDocuments;

  const DeathClaimItem({
    required this.id,
    required this.policyId,
    required this.claimNumber,
    required this.policyNumber,
    required this.status,
    required this.dateOfDeath,
    required this.causeCategory,
    required this.causeOfDeath,
    required this.isEarlyClaim,
    this.stateAtDeath,
    required this.grossAmount,
    required this.loanOutstanding,
    required this.netPayable,
    this.decisionReason,
    this.payoutPreview = const [],
    this.requiredDocuments = const [],
  });

  factory DeathClaimItem.fromJson(Map<String, dynamic> json) {
    return DeathClaimItem(
      id: NbFormatters.toInt(json['id']),
      policyId: NbFormatters.toInt(json['policyId']),
      claimNumber: json['claimNumber']?.toString() ?? '',
      policyNumber: json['policyNumber']?.toString() ?? '',
      status: json['status']?.toString() ?? 'REGISTERED',
      dateOfDeath: json['dateOfDeath']?.toString() ?? '',
      causeCategory: json['causeCategory']?.toString() ?? '',
      causeOfDeath: json['causeOfDeath']?.toString() ?? '',
      isEarlyClaim: json['isEarlyClaim'] == true || json['isEarlyClaim'] == 1,
      stateAtDeath: json['stateAtDeath']?.toString(),
      grossAmount: NbFormatters.toDouble(
        json['grossAmount'] ?? json['claimAmount'],
      ),
      loanOutstanding: NbFormatters.toDouble(
        json['loanOutstanding'] ?? json['loanDeducted'],
      ),
      netPayable: NbFormatters.toDouble(json['netPayable']),
      decisionReason:
          (json['reviewNote'] ?? json['decisionReason'])?.toString(),
      payoutPreview: (json['payoutPreview'] as List? ?? const [])
          .whereType<Map>()
          .map((e) => ClaimPayoutPreview.fromJson(Map<String, dynamic>.from(e)))
          .toList(),
      requiredDocuments:
          ((json['requiredDocuments'] ?? json['documents']) as List? ?? const [])
              .map((e) => e.toString())
              .toList(),
    );
  }
}
