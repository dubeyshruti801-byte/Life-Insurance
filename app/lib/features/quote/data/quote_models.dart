import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/nb_breakdown.dart';

class InsurancePlan {
  final int id;
  final String code;
  final String name;
  final String planType; // ENDOWMENT | TERM
  final int minEntryAge;
  final int maxEntryAge;
  final int minTerm;
  final int maxTerm;
  final int maxMaturityAge;
  final double minSumAssured;
  final double maxSumAssured;
  final double sumAssuredStep;
  final double bonusRatePer1000;
  final int graceDays;
  final int graceDaysMonthly;
  final bool isActive;

  const InsurancePlan({
    required this.id,
    required this.code,
    required this.name,
    required this.planType,
    required this.minEntryAge,
    required this.maxEntryAge,
    required this.minTerm,
    required this.maxTerm,
    required this.maxMaturityAge,
    required this.minSumAssured,
    required this.maxSumAssured,
    required this.sumAssuredStep,
    required this.bonusRatePer1000,
    required this.graceDays,
    required this.graceDaysMonthly,
    required this.isActive,
  });

  bool get isTerm => planType.toUpperCase() == 'TERM';

  factory InsurancePlan.fromJson(Map<String, dynamic> json) {
    return InsurancePlan(
      id: NbFormatters.toInt(json['id']),
      code: json['code']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      planType: json['planType']?.toString() ?? 'ENDOWMENT',
      minEntryAge: NbFormatters.toInt(json['minEntryAge'], fallback: 18),
      maxEntryAge: NbFormatters.toInt(json['maxEntryAge'], fallback: 55),
      minTerm: NbFormatters.toInt(json['minTerm'], fallback: 10),
      maxTerm: NbFormatters.toInt(json['maxTerm'], fallback: 30),
      maxMaturityAge: NbFormatters.toInt(json['maxMaturityAge'], fallback: 65),
      minSumAssured: NbFormatters.toDouble(json['minSumAssured'], fallback: 100000),
      maxSumAssured:
          NbFormatters.toDouble(json['maxSumAssured'], fallback: 10000000),
      sumAssuredStep:
          NbFormatters.toDouble(json['sumAssuredStep'], fallback: 10000),
      bonusRatePer1000: NbFormatters.toDouble(json['bonusRatePer1000']),
      graceDays: NbFormatters.toInt(json['graceDays'], fallback: 30),
      graceDaysMonthly:
          NbFormatters.toInt(json['graceDaysMonthly'], fallback: 15),
      isActive: json['isActive'] == null
          ? true
          : json['isActive'] == true || json['isActive'] == 1,
    );
  }
}

class QuoteResult {
  final int age;
  final double ratePer1000;
  final double basePremium;
  final double termFactor;
  final double termAdjustedPremium;
  final double rebate;
  final double tobaccoExtra;
  final double annualPremium;
  final double modalLoadingPercent;
  final double tax;
  final int installmentsPerYear;
  final double installmentAmount;
  final List<String> reasons;
  final List<NbBreakdownStep> breakdownSteps;

  const QuoteResult({
    required this.age,
    required this.ratePer1000,
    required this.basePremium,
    required this.termFactor,
    required this.termAdjustedPremium,
    required this.rebate,
    required this.tobaccoExtra,
    required this.annualPremium,
    required this.modalLoadingPercent,
    required this.tax,
    required this.installmentsPerYear,
    required this.installmentAmount,
    required this.reasons,
    required this.breakdownSteps,
  });

  factory QuoteResult.fromJson(Map<String, dynamic> json) {
    final age = NbFormatters.toInt(json['age']);
    final rate = NbFormatters.toDouble(json['ratePer1000']);
    final base = NbFormatters.toDouble(json['basePremium']);
    final termFactor =
        NbFormatters.toDouble(json['termFactor'], fallback: 1.0);
    final termAdjusted = NbFormatters.toDouble(
      json['termAdjusted'] ?? json['termAdjustment'] ?? json['afterTerm'],
      fallback: base * termFactor,
    );
    final rebate = NbFormatters.toDouble(json['rebate']);
    final tobaccoExtra = NbFormatters.toDouble(json['tobaccoExtra']);
    final annual = NbFormatters.toDouble(json['annualPremium']);
    final modalLoading = NbFormatters.toDouble(json['modalLoading']);
    final tax = NbFormatters.toDouble(json['tax']);
    final perYear = NbFormatters.toInt(
      json['installmentsPerYear'] ?? json['instalmentsPerYear'],
      fallback: 1,
    );
    final installment = NbFormatters.toDouble(
      json['installmentPremium'] ??
          json['installmentAmount'] ??
          json['instalmentAmount'] ??
          json['installment'] ??
          json['instalment'],
    );

    final rawReasons = json['errors'] ?? json['reasons'];
    final reasons = rawReasons is List
        ? rawReasons.map((e) => e.toString()).toList()
        : const <String>[];

    final steps = <NbBreakdownStep>[];
    final rawSteps = json['steps'] ?? json['breakdown'];
    if (rawSteps is List && rawSteps.isNotEmpty) {
      for (final s in rawSteps) {
        if (s is Map) {
          steps.add(
            NbBreakdownStep(
              ruleCode: (s['rule'] ?? s['br'] ?? s['code'])?.toString(),
              label: (s['label'] ?? s['step'] ?? 'Calculation').toString(),
              value: s['amount'] != null
                  ? NbFormatters.inr(NbFormatters.toNum(s['amount']))
                  : (s['value']?.toString() ?? ''),
              detail: s['detail']?.toString(),
            ),
          );
        }
      }
    }

    if (steps.isEmpty) {
      steps.addAll([
        NbBreakdownStep(
          ruleCode: 'BR-01',
          label: 'Completed entry age',
          value: '$age yrs',
        ),
        NbBreakdownStep(
          ruleCode: 'BR-02',
          label: 'Base premium (rate ₹${rate.toStringAsFixed(2)} / 1,000)',
          value: NbFormatters.inr(base),
          detail: 'Term factor: ${termFactor.toStringAsFixed(2)} → ${NbFormatters.inr(termAdjusted)}',
        ),
        NbBreakdownStep(
          ruleCode: 'BR-03',
          label: 'Sum assured rebate',
          value: '- ${NbFormatters.inr(rebate)}',
        ),
        NbBreakdownStep(
          ruleCode: 'BR-03',
          label: 'Tobacco loading (+25% if applicable)',
          value: '+ ${NbFormatters.inr(tobaccoExtra)}',
        ),
        NbBreakdownStep(
          ruleCode: 'BR-04',
          label: 'Annual premium',
          value: NbFormatters.inr(annual),
        ),
        NbBreakdownStep(
          ruleCode: 'BR-04',
          label: 'Per instalment ($perYear/year)',
          value: NbFormatters.inr(installment),
          detail: tax > 0 ? 'Includes tax ${NbFormatters.inr(tax)}' : null,
        ),
      ]);
    }

    return QuoteResult(
      age: age,
      ratePer1000: rate,
      basePremium: base,
      termFactor: termFactor,
      termAdjustedPremium: termAdjusted,
      rebate: rebate,
      tobaccoExtra: tobaccoExtra,
      annualPremium: annual,
      modalLoadingPercent: modalLoading,
      tax: tax,
      installmentsPerYear: perYear,
      installmentAmount: installment,
      reasons: reasons,
      breakdownSteps: steps,
    );
  }
}
