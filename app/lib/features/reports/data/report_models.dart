import '../../../core/utils/formatters.dart';

class DashboardSummary {
  final String month;
  final int policiesIssued;
  final double premiumCollected;
  final int installmentsOverdue;
  final int policiesLapsed;
  final int openClaims;
  final double loanOutstanding;

  const DashboardSummary({
    required this.month,
    required this.policiesIssued,
    required this.premiumCollected,
    required this.installmentsOverdue,
    required this.policiesLapsed,
    required this.openClaims,
    required this.loanOutstanding,
  });

  factory DashboardSummary.fromJson(Map<String, dynamic> json) {
    return DashboardSummary(
      month: json['month']?.toString() ?? '',
      policiesIssued: NbFormatters.toInt(json['policiesIssued']),
      premiumCollected: NbFormatters.toDouble(json['premiumCollected']),
      installmentsOverdue: NbFormatters.toInt(
        json['installmentsOverdue'] ?? json['instalmentsOverdue'],
      ),
      policiesLapsed: NbFormatters.toInt(json['policiesLapsed']),
      openClaims: NbFormatters.toInt(json['openClaims']),
      loanOutstanding: NbFormatters.toDouble(json['loanOutstanding']),
    );
  }
}
