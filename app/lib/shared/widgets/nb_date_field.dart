import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/theme/nb_tokens.dart';
import '../../core/utils/formatters.dart';
import 'nb_text_field.dart';

/// ISO `YYYY-MM-DD` date picker field matching backend date contract.
class NbDateField extends StatelessWidget {
  final String label;
  final String? valueIso;
  final DateTime? firstDate;
  final DateTime? lastDate;
  final DateTime? initialDate;
  final String? errorText;
  final String? helperText;
  final ValueChanged<String> onSelected;
  final FormFieldValidator<String>? validator;

  const NbDateField({
    super.key,
    required this.label,
    required this.valueIso,
    required this.onSelected,
    this.firstDate,
    this.lastDate,
    this.initialDate,
    this.errorText,
    this.helperText,
    this.validator,
  });

  Future<void> _pickDate(BuildContext context) async {
    final now = DateTime.now();
    final min = firstDate ?? DateTime(1920, 1, 1);
    final max = lastDate ?? DateTime(2100, 12, 31);
    DateTime seed = initialDate ?? now;
    if (valueIso != null && valueIso!.isNotEmpty) {
      final parsed = DateTime.tryParse(valueIso!);
      if (parsed != null) seed = parsed;
    }
    if (seed.isBefore(min)) seed = min;
    if (seed.isAfter(max)) seed = max;

    final picked = await showDatePicker(
      context: context,
      initialDate: seed,
      firstDate: min,
      lastDate: max,
    );
    if (picked != null) {
      onSelected(NbFormatters.isoDate(picked));
    }
  }

  @override
  Widget build(BuildContext context) {
    return NbTextField(
      key: ValueKey('date_${label}_$valueIso'),
      label: label,
      hint: 'YYYY-MM-DD',
      initialValue: valueIso ?? '',
      readOnly: true,
      errorText: errorText,
      helperText: helperText,
      validator: validator,
      onTap: () => _pickDate(context),
      suffixIcon: IconButton(
        onPressed: () => _pickDate(context),
        icon: const Icon(LucideIcons.calendar, size: 18, color: NbColors.ink),
      ),
    );
  }
}
