import 'package:flutter/material.dart';
import '../../core/theme/nb_theme.dart';
import '../../core/theme/nb_tokens.dart';
import '../../core/utils/formatters.dart';
import 'nb_card.dart';
import 'nb_empty.dart';

class NbReportColumn {
  final String key;
  final String label;
  final String type; // text | money | date | number

  const NbReportColumn({
    required this.key,
    required this.label,
    required this.type,
  });

  factory NbReportColumn.fromJson(Map<String, dynamic> json) {
    return NbReportColumn(
      key: json['key']?.toString() ?? '',
      label: json['label']?.toString() ?? '',
      type: json['type']?.toString() ?? 'text',
    );
  }
}

class NbReportData {
  final List<NbReportColumn> columns;
  final List<Map<String, dynamic>> rows;
  final Map<String, dynamic> totals;

  const NbReportData({
    required this.columns,
    required this.rows,
    required this.totals,
  });

  factory NbReportData.fromJson(Map<String, dynamic> json) {
    final cols = (json['columns'] as List? ?? const [])
        .whereType<Map>()
        .map((e) => NbReportColumn.fromJson(Map<String, dynamic>.from(e)))
        .toList();
    final rawRows = (json['rows'] as List? ?? const [])
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
    final rawTotals = json['totals'] is Map
        ? Map<String, dynamic>.from(json['totals'] as Map)
        : <String, dynamic>{};
    return NbReportData(columns: cols, rows: rawRows, totals: rawTotals);
  }
}

/// Renders `{ columns, rows, totals }` as stacked mobile cards at <640px
/// or a scrollable horizontal data table on wider viewports.
class NbReportList extends StatelessWidget {
  final NbReportData report;

  const NbReportList({super.key, required this.report});

  String _formatCell(NbReportColumn col, dynamic value) {
    if (value == null) return '—';
    switch (col.type) {
      case 'money':
        return NbFormatters.inr(NbFormatters.toNum(value));
      case 'date':
        return NbFormatters.dateLabel(value.toString());
      case 'number':
        return value.toString();
      default:
        return value.toString();
    }
  }

  @override
  Widget build(BuildContext context) {
    if (report.rows.isEmpty) {
      return const NbEmpty(
        title: 'No report records',
        message: 'No rows match your selected date range or filters.',
      );
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        final wide = constraints.maxWidth >= 640;
        if (!wide) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (report.totals.isNotEmpty) ...[
                NbCard(
                  color: NbColors.marigold,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Totals',
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      const SizedBox(height: 8),
                      ...report.columns
                          .where((c) => report.totals.containsKey(c.key))
                          .map(
                            (col) => Padding(
                              padding: const EdgeInsets.symmetric(vertical: 2),
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Flexible(
                                    child: Text(
                                      col.label,
                                      style: Theme.of(context)
                                          .textTheme
                                          .bodyMedium,
                                    ),
                                  ),
                                  Text(
                                    _formatCell(col, report.totals[col.key]),
                                    style: nbTabularStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
              ],
              ...report.rows.map(
                (row) => Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: NbCard(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      children: report.columns.map((col) {
                        return Padding(
                          padding: const EdgeInsets.symmetric(vertical: 4),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                flex: 4,
                                child: Text(
                                  col.label,
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                flex: 5,
                                child: Text(
                                  _formatCell(col, row[col.key]),
                                  textAlign: TextAlign.right,
                                  style: nbTabularStyle(
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                ),
              ),
            ],
          );
        }

        return NbCard(
          padding: const EdgeInsets.all(8),
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: DataTable(
              columns: report.columns
                  .map(
                    (c) => DataColumn(
                      label: Text(
                        c.label,
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  )
                  .toList(),
              rows: [
                ...report.rows.map(
                  (r) => DataRow(
                    cells: report.columns
                        .map(
                          (c) => DataCell(
                            Text(
                              _formatCell(c, r[c.key]),
                              style: nbTabularStyle(fontSize: 13.5),
                            ),
                          ),
                        )
                        .toList(),
                  ),
                ),
                if (report.totals.isNotEmpty)
                  DataRow(
                    color: const WidgetStatePropertyAll(NbColors.marigold),
                    cells: report.columns
                        .map(
                          (c) => DataCell(
                            Text(
                              report.totals.containsKey(c.key)
                                  ? _formatCell(c, report.totals[c.key])
                                  : (c == report.columns.first ? 'Totals' : ''),
                              style: nbTabularStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        )
                        .toList(),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}
