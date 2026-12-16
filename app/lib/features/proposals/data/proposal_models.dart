import '../../../core/utils/formatters.dart';

class ProposerSummary {
  final int id;
  final String fullName;
  final String dateOfBirth;
  final String gender;
  final String mobile;
  final String email;
  final String pan;
  final String address;
  final String occupation;
  final bool tobaccoUse;

  const ProposerSummary({
    required this.id,
    required this.fullName,
    required this.dateOfBirth,
    required this.gender,
    required this.mobile,
    required this.email,
    required this.pan,
    required this.address,
    required this.occupation,
    required this.tobaccoUse,
  });

  factory ProposerSummary.fromJson(Map<String, dynamic> json) {
    return ProposerSummary(
      id: NbFormatters.toInt(json['id']),
      fullName: json['fullName']?.toString() ?? '',
      dateOfBirth: json['dateOfBirth']?.toString() ?? '',
      gender: json['gender']?.toString() ?? '',
      mobile: json['mobile']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      pan: json['pan']?.toString() ?? '',
      address: json['address']?.toString() ?? '',
      occupation: json['occupation']?.toString() ?? '',
      tobaccoUse: json['tobaccoUse'] == true || json['tobaccoUse'] == 1,
    );
  }
}

class NomineeItem {
  final int? id;
  final String fullName;
  final String relation;
  final String dateOfBirth;
  final double sharePercent;
  final String appointeeName;
  final String appointeeRelation;
  final bool isDeceased;

  const NomineeItem({
    this.id,
    required this.fullName,
    required this.relation,
    required this.dateOfBirth,
    required this.sharePercent,
    this.appointeeName = '',
    this.appointeeRelation = '',
    this.isDeceased = false,
  });

  bool get isMinor {
    final dob = DateTime.tryParse(dateOfBirth);
    if (dob == null) return false;
    final now = DateTime.now();
    int age = now.year - dob.year;
    if (now.month < dob.month ||
        (now.month == dob.month && now.day < dob.day)) {
      age--;
    }
    return age < 18;
  }

  Map<String, dynamic> toJson() {
    return {
      'fullName': fullName.trim(),
      'relation': relation.trim(),
      'dateOfBirth': dateOfBirth,
      'sharePercent': sharePercent,
      if (isMinor || appointeeName.trim().isNotEmpty) ...{
        'appointeeName': appointeeName.trim(),
        'appointeeRelation': appointeeRelation.trim(),
      },
    };
  }

  factory NomineeItem.fromJson(Map<String, dynamic> json) {
    return NomineeItem(
      id: json['id'] != null ? NbFormatters.toInt(json['id']) : null,
      fullName: json['fullName']?.toString() ?? '',
      relation: json['relation']?.toString() ?? '',
      dateOfBirth: json['dateOfBirth']?.toString() ?? '',
      sharePercent: NbFormatters.toDouble(json['sharePercent']),
      appointeeName: json['appointeeName']?.toString() ?? '',
      appointeeRelation: json['appointeeRelation']?.toString() ?? '',
      isDeceased: json['isDeceased'] == true || json['isDeceased'] == 1,
    );
  }
}

class ProposalSummary {
  final int id;
  final String proposalNumber;
  final String status;
  final String proposerName;
  final String planName;
  final double sumAssured;
  final int termYears;
  final String paymentMode;
  final double installmentAmount;
  final String? decisionReason;
  final String? createdAt;
  final int? policyId;
  final bool hasFirstReceipt;

  const ProposalSummary({
    required this.id,
    required this.proposalNumber,
    required this.status,
    required this.proposerName,
    required this.planName,
    required this.sumAssured,
    required this.termYears,
    required this.paymentMode,
    required this.installmentAmount,
    this.decisionReason,
    this.createdAt,
    this.policyId,
    this.hasFirstReceipt = false,
  });

  factory ProposalSummary.fromJson(Map<String, dynamic> json) {
    final proposer = json['proposer'] is Map ? json['proposer'] as Map : null;
    final plan = json['plan'] is Map ? json['plan'] as Map : null;
    return ProposalSummary(
      id: NbFormatters.toInt(json['id']),
      proposalNumber: json['proposalNumber']?.toString() ?? '',
      status: json['status']?.toString() ?? 'PENDING',
      proposerName: (json['proposerName'] ?? proposer?['fullName'] ?? '').toString(),
      planName: (json['planName'] ?? plan?['name'] ?? '').toString(),
      sumAssured: NbFormatters.toDouble(json['sumAssured']),
      termYears: NbFormatters.toInt(json['termYears']),
      paymentMode: json['paymentMode']?.toString() ?? 'YEARLY',
      installmentAmount: NbFormatters.toDouble(
        json['installmentPremium'] ??
            json['installmentAmount'] ??
            json['instalmentAmount'],
      ),
      decisionReason:
          (json['declineReason'] ?? json['decisionReason'])?.toString(),
      createdAt: json['createdAt']?.toString(),
      policyId: json['policyId'] != null ? NbFormatters.toInt(json['policyId']) : null,
      hasFirstReceipt: json['hasFirstReceipt'] == true ||
          json['firstReceiptId'] != null ||
          json['firstReceipt'] != null,
    );
  }
}

class ProposalDetail {
  final ProposalSummary summary;
  final ProposerSummary? proposer;
  final List<NomineeItem> nominees;
  final double annualPremium;

  const ProposalDetail({
    required this.summary,
    this.proposer,
    required this.nominees,
    required this.annualPremium,
  });

  factory ProposalDetail.fromJson(Map<String, dynamic> json) {
    final rawNominees = json['nominees'] is List
        ? json['nominees'] as List
        : const [];
    final nestedProposer = json['proposer'] is Map
        ? ProposerSummary.fromJson(
            Map<String, dynamic>.from(json['proposer'] as Map),
          )
        : (json['proposerName'] != null
            ? ProposerSummary(
                id: NbFormatters.toInt(json['proposerId']),
                fullName: json['proposerName']?.toString() ?? '',
                dateOfBirth: json['proposerDob']?.toString() ?? '',
                gender: json['proposerGender']?.toString() ?? '',
                mobile: json['proposerMobile']?.toString() ?? '',
                email: json['proposerEmail']?.toString() ?? '',
                pan: json['proposerPan']?.toString() ?? '',
                address: json['proposerAddress']?.toString() ?? '',
                occupation: json['proposerOccupation']?.toString() ?? '',
                tobaccoUse: json['proposerTobacco'] == true ||
                    json['proposerTobacco'] == 1,
              )
            : null);

    return ProposalDetail(
      summary: ProposalSummary.fromJson(json),
      proposer: nestedProposer,
      nominees: rawNominees
          .whereType<Map>()
          .map((e) => NomineeItem.fromJson(Map<String, dynamic>.from(e)))
          .toList(),
      annualPremium: NbFormatters.toDouble(json['annualPremium']),
    );
  }
}

class PagedResult<T> {
  final List<T> items;
  final int total;
  final int page;
  final int limit;

  const PagedResult({
    required this.items,
    required this.total,
    required this.page,
    required this.limit,
  });

  bool get hasMore => items.length + ((page - 1) * limit) < total;
}
