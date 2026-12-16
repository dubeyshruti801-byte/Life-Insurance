import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'nb_text_field.dart';
import '../../core/theme/nb_tokens.dart';

/// Numeric/INR money input using numeric keyboard and `₹` prefix.
class NbMoneyField extends StatelessWidget {
  final String label;
  final String? hint;
  final TextEditingController? controller;
  final String? errorText;
  final String? helperText;
  final bool allowDecimal;
  final bool readOnly;
  final ValueChanged<String>? onChanged;
  final FormFieldValidator<String>? validator;

  const NbMoneyField({
    super.key,
    required this.label,
    this.hint,
    this.controller,
    this.errorText,
    this.helperText,
    this.allowDecimal = true,
    this.readOnly = false,
    this.onChanged,
    this.validator,
  });

  @override
  Widget build(BuildContext context) {
    return NbTextField(
      label: label,
      hint: hint ?? '0.00',
      controller: controller,
      errorText: errorText,
      helperText: helperText,
      readOnly: readOnly,
      onChanged: onChanged,
      validator: validator,
      keyboardType: TextInputType.numberWithOptions(decimal: allowDecimal),
      inputFormatters: [
        FilteringTextInputFormatter.allow(
          allowDecimal ? RegExp(r'^\d*\.?\d{0,2}') : RegExp(r'^\d*'),
        ),
      ],
      prefixIconConstraints: const BoxConstraints(minWidth: 34, minHeight: 34),
      prefixIcon: const Center(
        widthFactor: 1,
        child: Padding(
          padding: EdgeInsets.only(left: 14, right: 6),
          child: Text(
            '₹',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w800,
              color: NbColors.ink,
            ),
          ),
        ),
      ),
    );
  }
}
