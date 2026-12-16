import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_breakdown.dart';
import '../../proposals/data/proposal_models.dart';

class PolicyPlanRef {
  final String name;
  final String planType;

  const PolicyPlanRef({required this.name, required this.planType});

  bool get isTerm => planType.toUpperCase() == 'TERM';

  factory PolicyPlanRef.fromJson(Map<String, dynamic> json) {
    return PolicyPlanRef(
      name: json['name']?.toString() ?? '',
      planType: json['planType']?.toString() ?? 'ENDOWMENT',
    );
  }
}

class NextDueRef {
  final String dueDate;
  final double amount;

  const NextDueRef({required this.dueDate, required this.amount});

  factory NextDueRef.fromJson(Map<String, dynamic> json) {
    return NextDueRef(
      dueDate: json['dueDate']?.toString() ?? '',
      amount: NbFormatters.toDouble(json['amount']),
    );
  }
}

class PolicySummary {
  final int id;
  final String policyNumber;
  final String status;
  final double sumAssured;
  final double? paidUpSumAssured;
  final int termYears;
  final String paymentMode;
  final double installmentAmount;
  final double annualPremium;
  final String commencementDate;
  final String maturityDate;
  final PolicyPlanRef plan;
  final ProposerSummary? proposer;
  final List<NomineeItem> nominees;
  final NextDueRef? nextDue;
  final int overdueCount;
  final int yearsPaid;

  const PolicySummary({
    required this.id,
    required this.policyNumber,
    required this.status,
    required this.sumAssured,
    this.paidUpSumAssured,
    required this.termYears,
    required this.paymentMode,
    required this.installmentAmount,
    required this.annualPremium,
    required this.commencementDate,
    required this.maturityDate,
    required this.plan,
    this.proposer,
    this.nominees = const [],
    this.nextDue,
    this.overdueCount = 0,
    this.yearsPaid = 0,
  });

  factory PolicySummary.fromJson(Map<String, dynamic> json) {
    final planMap = json['plan'] is Map
        ? Map<String, dynamic>.from(json['plan'] as Map)
        : <String, dynamic>{
            'name': json['planName'] ?? '',
            'planType': json['planType'] ?? 'ENDOWMENT',
          };
    final propMap = json['proposer'] is Map
        ? Map<String, dynamic>.from(json['proposer'] as Map)
        : (json['proposerName'] != null
            ? <String, dynamic>{'fullName': json['proposerName']}
            : null);

    return PolicySummary(
      id: NbFormatters.toInt(json['id']),
      policyNumber: json['policyNumber']?.toString() ?? '',
      status: json['status']?.toString() ?? 'IN_FORCE',
      sumAssured: NbFormatters.toDouble(json['sumAssured']),
      paidUpSumAssured: json['paidUpSumAssured'] != null
          ? NbFormatters.toDouble(json['paidUpSumAssured'])
          : null,
      termYears: NbFormatters.toInt(json['termYears']),
      paymentMode: json['paymentMode']?.toString() ?? 'YEARLY',
      installmentAmount: NbFormatters.toDouble(
        json['installmentPremium'] ??
            json['installmentAmount'] ??
            json['instalmentAmount'],
      ),
      annualPremium: NbFormatters.toDouble(json['annualPremium']),
      commencementDate: json['commencementDate']?.toString() ?? '',
      maturityDate: json['maturityDate']?.toString() ?? '',
      plan: PolicyPlanRef.fromJson(planMap),
      proposer: propMap != null ? ProposerSummary.fromJson(propMap) : null,
      nominees: (json['nominees'] as List? ?? const [])
          .whereType<Map>()
          .map((e) => NomineeItem.fromJson(Map<String, dynamic>.from(e)))
          .toList(),
      nextDue: json['nextDue'] is Map
          ? NextDueRef.fromJson(
              Map<String, dynamic>.from(json['nextDue'] as Map),
            )
          : null,
      overdueCount: NbFormatters.toInt(json['overdueCount']),
      yearsPaid: NbFormatters.toInt(json['yearsPaid']),
    );
  }
}

class ScheduleInstallment {
  final int id;
  final int installmentNumber;
  final String dueDate;
  final double amount;
  final String status;
  final String? paidDate;

  const ScheduleInstallment({
    required this.id,
    required this.installmentNumber,
    required this.dueDate,
    required this.amount,
    required this.status,
    this.paidDate,
  });

  factory ScheduleInstallment.fromJson(Map<String, dynamic> json) {
    return ScheduleInstallment(
      id: NbFormatters.toInt(json['id']),
      installmentNumber: NbFormatters.toInt(
        json['installmentNumber'] ?? json['instalmentNumber'] ?? json['sequenceNumber'],
      ),
      dueDate: json['dueDate']?.toString() ?? '',
      amount: NbFormatters.toDouble(json['amount']),
      status: json['status']?.toString() ?? 'DUE',
      paidDate: (json['paidDate'] ?? json['paidAt'])?.toString(),
    );
  }
}

class ReceiptItem {
  final int id;
  final int policyId;
  final String receiptNumber;
  final String receiptType;
  final String paymentMethod;
  final String? referenceNumber;
  final double amount;
  final String receiptDate;
  final String? policyNumber;
  final int? reversedReceiptId;
  final String? reversalReason;

  const ReceiptItem({
    required this.id,
    required this.policyId,
    required this.receiptNumber,
    required this.receiptType,
    required this.paymentMethod,
    this.referenceNumber,
    required this.amount,
    required this.receiptDate,
    this.policyNumber,
    this.reversedReceiptId,
    this.reversalReason,
  });

  factory ReceiptItem.fromJson(Map<String, dynamic> json) {
    return ReceiptItem(
      id: NbFormatters.toInt(json['id']),
      policyId: NbFormatters.toInt(json['policyId']),
      receiptNumber: json['receiptNumber']?.toString() ?? '',
      receiptType: json['receiptType']?.toString() ?? 'PREMIUM',
      paymentMethod: json['paymentMethod']?.toString() ?? '',
      referenceNumber: json['referenceNumber']?.toString(),
      amount: NbFormatters.toDouble(json['amount']),
      receiptDate: (json['receiptDate'] ?? json['businessDate'] ?? json['createdAt'] ?? '')
          .toString(),
      policyNumber: json['policyNumber']?.toString(),
      reversedReceiptId: (json['reversesReceiptId'] ?? json['reversedReceiptId']) != null
          ? NbFormatters.toInt(json['reversesReceiptId'] ?? json['reversedReceiptId'])
          : null,
      reversalReason: (json['reason'] ?? json['reversalReason'])?.toString(),
    );
  }

  String toShareText({String? policyNo}) {
    final pNo = policyNumber ?? policyNo ?? '#$policyId';
    final buf = StringBuffer()
      ..writeln('Life Insurance Payment Receipt')
      ..writeln('Receipt No: $receiptNumber')
      ..writeln('Policy No: $pNo')
      ..writeln('Type: ${NbFormatters.humanizeEnum(receiptType)}')
      ..writeln('Amount: ${NbFormatters.inr(amount)}')
      ..writeln('Method: ${NbFormatters.humanizeEnum(paymentMethod)}')
      ..writeln('Date: ${NbFormatters.dateLabel(receiptDate)}');
    if (referenceNumber != null && referenceNumber!.isNotEmpty) {
      buf.writeln('Reference: $referenceNumber');
    }
    return buf.toString().trim();
  }
}

class RevivalQuote {
  final bool eligible;
  final String? reason;
  final double arrears;
  final double interest;
  final double total;
  final int daysOverdue;
  final bool healthDeclarationRequired;
  final List<NbBreakdownStep> steps;

  const RevivalQuote({
    required this.eligible,
    this.reason,
    required this.arrears,
    required this.interest,
    required this.total,
    required this.daysOverdue,
    required this.healthDeclarationRequired,
    required this.steps,
  });

  factory RevivalQuote.fromJson(Map<String, dynamic> json) {
    final arrears =
        NbFormatters.toDouble(json['arrearsAmount'] ?? json['arrears']);
    final interest =
        NbFormatters.toDouble(json['interestAmount'] ?? json['interest']);
    final total = NbFormatters.toDouble(json['totalAmount'] ?? json['total']);
    final days = NbFormatters.toInt(
      json['daysElapsed'] ?? json['daysOverdue'] ?? json['days'],
    );
    final healthReq = json['healthDeclarationRequired'] == true ||
        json['healthDeclarationRequired'] == 1 ||
        json['requiresHealthDeclaration'] == true ||
        days > 180;

    return RevivalQuote(
      eligible: json['ok'] != null
          ? json['ok'] == true
          : (json['eligible'] == null ? true : json['eligible'] == true),
      reason: (json['error'] ?? json['reason'])?.toString(),
      arrears: arrears,
      interest: interest,
      total: total,
      daysOverdue: days,
      healthDeclarationRequired: healthReq,
      steps: [
        NbBreakdownStep(
          ruleCode: 'BR-09',
          label: 'Days since first unpaid due date',
          value: '$days days',
          detail: 'Revival window is within 2 years; health declaration after 180 days.',
        ),
        NbBreakdownStep(
          ruleCode: 'BR-09',
          label: 'Unpaid instalment arrears',
          value: NbFormatters.inr(arrears),
        ),
        NbBreakdownStep(
          ruleCode: 'BR-09',
          label: 'Simple interest at 9% p.a.',
          value: NbFormatters.inr(interest),
        ),
        NbBreakdownStep(
          ruleCode: 'BR-09',
          label: 'Total revival payable',
          value: NbFormatters.inr(total),
        ),
      ],
    );
  }
}

class RevivalRequestItem {
  final int id;
  final int policyId;
  final String status;
  final double totalAmount;
  final String? requestedAt;
  final String? decisionReason;

  const RevivalRequestItem({
    required this.id,
    required this.policyId,
    required this.status,
    required this.totalAmount,
    this.requestedAt,
    this.decisionReason,
  });

  factory RevivalRequestItem.fromJson(Map<String, dynamic> json) {
    return RevivalRequestItem(
      id: NbFormatters.toInt(json['id']),
      policyId: NbFormatters.toInt(json['policyId']),
      status: json['status']?.toString() ?? 'REQUESTED',
      totalAmount: NbFormatters.toDouble(
        json['totalAmount'] ?? json['total'] ?? json['revivalAmount'],
      ),
      requestedAt:
          (json['requestDate'] ?? json['requestedAt'] ?? json['businessDate'] ?? json['createdAt'])
              ?.toString(),
      decisionReason: (json['reason'] ?? json['decisionReason'])?.toString(),
    );
  }
}

class MaturityYearRow {
  final int year;
  final bool paidOnTime;
  final double bonus;

  const MaturityYearRow({
    required this.year,
    required this.paidOnTime,
    required this.bonus,
  });

  factory MaturityYearRow.fromJson(Map<String, dynamic> json) {
    return MaturityYearRow(
      year: NbFormatters.toInt(json['year']),
      paidOnTime: json['paidOnTime'] == true || json['paidOnTime'] == 1,
      bonus: NbFormatters.toDouble(json['bonus']),
    );
  }
}

class MaturityValueResult {
  final String asOnDate;
  final double sumAssured;
  final List<MaturityYearRow> years;
  final double totalBonus;
  final double terminalBonus;
  final double total;

  const MaturityValueResult({
    required this.asOnDate,
    required this.sumAssured,
    required this.years,
    required this.totalBonus,
    required this.terminalBonus,
    required this.total,
  });

  factory MaturityValueResult.fromJson(Map<String, dynamic> json) {
    return MaturityValueResult(
      asOnDate: json['asOnDate']?.toString() ?? '',
      sumAssured: NbFormatters.toDouble(json['sumAssured']),
      years: (json['years'] as List? ?? const [])
          .whereType<Map>()
          .map((e) => MaturityYearRow.fromJson(Map<String, dynamic>.from(e)))
          .toList(),
      totalBonus: NbFormatters.toDouble(json['totalBonus']),
      terminalBonus: NbFormatters.toDouble(json['terminalBonus']),
      total: NbFormatters.toDouble(json['total']),
    );
  }
}

class SurrenderValueResult {
  final bool eligible;
  final String? reason;
  final int yearsPaid;
  final double gsv;
  final double ssv;
  final double factor;
  final double surrenderValue;
  final double loanOutstanding;
  final double netPayable;
  final double paidUpSumAssured;
  final double bonus;

  const SurrenderValueResult({
    required this.eligible,
    this.reason,
    required this.yearsPaid,
    required this.gsv,
    required this.ssv,
    required this.factor,
    required this.surrenderValue,
    required this.loanOutstanding,
    required this.netPayable,
    required this.paidUpSumAssured,
    required this.bonus,
  });

  factory SurrenderValueResult.fromJson(Map<String, dynamic> json) {
    return SurrenderValueResult(
      eligible: json['ok'] != null
          ? json['ok'] == true
          : (json['eligible'] == null ? true : json['eligible'] == true),
      reason: (json['error'] ?? json['reason'])?.toString(),
      yearsPaid: NbFormatters.toInt(json['yearsPaid']),
      gsv: NbFormatters.toDouble(json['gsv']),
      ssv: NbFormatters.toDouble(json['ssv']),
      factor: NbFormatters.toDouble(json['factor']),
      surrenderValue: NbFormatters.toDouble(
        json['surrenderValue'] ?? json['value'],
      ),
      loanOutstanding: NbFormatters.toDouble(json['loanOutstanding']),
      netPayable: NbFormatters.toDouble(json['netPayable']),
      paidUpSumAssured: NbFormatters.toDouble(json['paidUpSumAssured']),
      bonus: NbFormatters.toDouble(json['bonus']),
    );
  }

  List<NbBreakdownStep> get breakdownSteps => [
        NbBreakdownStep(
          ruleCode: 'BR-12',
          label: 'Full years paid',
          value: '$yearsPaid yrs',
          detail: 'Minimum 3 full years paid required for surrender.',
        ),
        NbBreakdownStep(
          ruleCode: 'BR-12',
          label: 'Guaranteed Surrender Value (GSV)',
          value: NbFormatters.inr(gsv),
          detail: '30% of premiums paid excluding first year',
        ),
        NbBreakdownStep(
          ruleCode: 'BR-12',
          label: 'Special Surrender Value (SSV)',
          value: NbFormatters.inr(ssv),
          detail:
              '(Paid-up SA ${NbFormatters.inrCompact(paidUpSumAssured)} + Bonus ${NbFormatters.inrCompact(bonus)}) × ${factor.toStringAsFixed(2)}',
        ),
        NbBreakdownStep(
          ruleCode: 'BR-12',
          label: 'Gross Surrender Value (max of GSV, SSV)',
          value: NbFormatters.inr(surrenderValue),
        ),
        NbBreakdownStep(
          ruleCode: 'BR-13',
          label: 'Less loan & accrued interest',
          value: '- ${NbFormatters.inr(loanOutstanding)}',
        ),
        NbBreakdownStep(
          ruleCode: 'BR-12',
          label: 'Net surrender payable',
          value: NbFormatters.inr(netPayable),
        ),
      ];
}

class SurrenderRequestItem {
  final int id;
  final int policyId;
  final String status;
  final double surrenderValue;
  final double netPayable;
  final String? decisionReason;
  final String? createdAt;

  const SurrenderRequestItem({
    required this.id,
    required this.policyId,
    required this.status,
    required this.surrenderValue,
    required this.netPayable,
    this.decisionReason,
    this.createdAt,
  });

  factory SurrenderRequestItem.fromJson(Map<String, dynamic> json) {
    return SurrenderRequestItem(
      id: NbFormatters.toInt(json['id']),
      policyId: NbFormatters.toInt(json['policyId']),
      status: json['status']?.toString() ?? 'REQUESTED',
      surrenderValue: NbFormatters.toDouble(json['surrenderValue']),
      netPayable: NbFormatters.toDouble(json['netPayable']),
      decisionReason: (json['reason'] ?? json['decisionReason'])?.toString(),
      createdAt:
          (json['requestDate'] ?? json['requestedAt'] ?? json['createdAt'])
              ?.toString(),
    );
  }
}

class LoanEligibility {
  final bool eligible;
  final String? reason;
  final double surrenderValue;
  final double maxLoan;
  final int? openLoanId;

  const LoanEligibility({
    required this.eligible,
    this.reason,
    required this.surrenderValue,
    required this.maxLoan,
    this.openLoanId,
  });

  factory LoanEligibility.fromJson(Map<String, dynamic> json) {
    return LoanEligibility(
      eligible: json['eligible'] == true,
      reason: json['reason']?.toString(),
      surrenderValue: NbFormatters.toDouble(json['surrenderValue']),
      maxLoan: NbFormatters.toDouble(json['maxLoan']),
      openLoanId: json['openLoanId'] != null
          ? NbFormatters.toInt(json['openLoanId'])
          : null,
    );
  }
}

class LoanTransactionItem {
  final int id;
  final String transactionType;
  final double amount;
  final double interestComponent;
  final double principalComponent;
  final String? paymentMethod;
  final String? referenceNumber;
  final String transactionDate;

  const LoanTransactionItem({
    required this.id,
    required this.transactionType,
    required this.amount,
    required this.interestComponent,
    required this.principalComponent,
    this.paymentMethod,
    this.referenceNumber,
    required this.transactionDate,
  });

  factory LoanTransactionItem.fromJson(Map<String, dynamic> json) {
    return LoanTransactionItem(
      id: NbFormatters.toInt(json['id']),
      transactionType:
          (json['type'] ?? json['transactionType'] ?? '').toString(),
      amount: NbFormatters.toDouble(json['amount']),
      interestComponent: NbFormatters.toDouble(
        json['interestPart'] ?? json['interestComponent'] ?? json['interestPaid'],
      ),
      principalComponent: NbFormatters.toDouble(
        json['principalPart'] ?? json['principalComponent'] ?? json['principalPaid'],
      ),
      paymentMethod: json['paymentMethod']?.toString(),
      referenceNumber: json['referenceNumber']?.toString(),
      transactionDate: (json['txnDate'] ??
              json['transactionDate'] ??
              json['businessDate'] ??
              json['createdAt'] ??
              '')
          .toString(),
    );
  }
}

class LoanDetail {
  final int id;
  final int policyId;
  final String status;
  final double requestedAmount;
  final double approvedAmount;
  final double principalOutstanding;
  final double accruedInterest;
  final double totalOutstanding;
  final double interestRate;
  final String? disbursementDate;
  final String? decisionReason;
  final List<LoanTransactionItem> transactions;

  const LoanDetail({
    required this.id,
    required this.policyId,
    required this.status,
    required this.requestedAmount,
    required this.approvedAmount,
    required this.principalOutstanding,
    required this.accruedInterest,
    required this.totalOutstanding,
    required this.interestRate,
    this.disbursementDate,
    this.decisionReason,
    this.transactions = const [],
  });

  factory LoanDetail.fromJson(Map<String, dynamic> json) {
    final principalOut = NbFormatters.toDouble(
      json['principalOutstanding'] ?? json['principalBalance'],
    );
    final interestOut = NbFormatters.toDouble(
      json['interestOutstanding'] ?? json['accruedInterest'],
    );
    final totalOut = json['totalOutstanding'] != null
        ? NbFormatters.toDouble(json['totalOutstanding'])
        : (principalOut + interestOut);

    return LoanDetail(
      id: NbFormatters.toInt(json['id']),
      policyId: NbFormatters.toInt(json['policyId']),
      status: json['status']?.toString() ?? 'REQUESTED',
      requestedAmount: NbFormatters.toDouble(
        json['principalRequested'] ?? json['requestedAmount'] ?? json['amount'],
      ),
      approvedAmount: NbFormatters.toDouble(
        json['principalApproved'] ??
            json['approvedAmount'] ??
            json['principalAmount'] ??
            json['principalRequested'] ??
            json['requestedAmount'],
      ),
      principalOutstanding: principalOut,
      accruedInterest: interestOut,
      totalOutstanding: totalOut,
      interestRate: NbFormatters.toDouble(json['interestRate'], fallback: 10),
      disbursementDate: (json['disbursedDate'] ??
              json['disbursementDate'] ??
              json['disbursedAt'])
          ?.toString(),
      decisionReason: (json['reason'] ?? json['decisionReason'])?.toString(),
      transactions: (json['transactions'] as List? ?? const [])
          .whereType<Map>()
          .map((e) => LoanTransactionItem.fromJson(Map<String, dynamic>.from(e)))
          .toList(),
    );
  }
}
