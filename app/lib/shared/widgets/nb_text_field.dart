import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/theme/nb_theme.dart';
import '../../core/theme/nb_tokens.dart';

/// Rounded Neubrutalist text field with 16px radius, 3px ink border,
/// >= 48px touch target, and server field-error support.
class NbTextField extends StatelessWidget {
  final String label;
  final String? hint;
  final TextEditingController? controller;
  final String? initialValue;
  final String? errorText;
  final String? helperText;
  final bool obscureText;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final List<TextInputFormatter>? inputFormatters;
  final int maxLines;
  final Widget? prefixIcon;
  final BoxConstraints? prefixIconConstraints;
  final Widget? suffixIcon;
  final bool readOnly;
  final bool enabled;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final FormFieldValidator<String>? validator;
  final VoidCallback? onTap;
  final TextCapitalization textCapitalization;

  const NbTextField({
    super.key,
    required this.label,
    this.hint,
    this.controller,
    this.initialValue,
    this.errorText,
    this.helperText,
    this.obscureText = false,
    this.keyboardType,
    this.textInputAction,
    this.inputFormatters,
    this.maxLines = 1,
    this.prefixIcon,
    this.prefixIconConstraints,
    this.suffixIcon,
    this.readOnly = false,
    this.enabled = true,
    this.onChanged,
    this.onSubmitted,
    this.validator,
    this.onTap,
    this.textCapitalization = TextCapitalization.none,
  });

  @override
  Widget build(BuildContext context) {
    final border = OutlineInputBorder(
      borderRadius: NbRadii.controlRadius,
      borderSide: const BorderSide(
        color: NbColors.ink,
        width: NbSpacing.borderWidth,
      ),
    );

    final errorBorder = OutlineInputBorder(
      borderRadius: NbRadii.controlRadius,
      borderSide: const BorderSide(
        color: NbColors.dangerText,
        width: NbSpacing.borderWidth,
      ),
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                fontWeight: FontWeight.w700,
              ),
        ),
        const SizedBox(height: 6),
        Container(
          decoration: BoxDecoration(
            borderRadius: NbRadii.controlRadius,
            boxShadow: const [NbShadows.compact],
          ),
          child: TextFormField(
            controller: controller,
            initialValue: initialValue,
            obscureText: obscureText,
            keyboardType: keyboardType,
            textInputAction: textInputAction,
            inputFormatters: inputFormatters,
            maxLines: maxLines,
            readOnly: readOnly,
            enabled: enabled,
            onChanged: onChanged,
            onFieldSubmitted: onSubmitted,
            validator: validator,
            onTap: onTap,
            textCapitalization: textCapitalization,
            style: nbTabularStyle(fontSize: 15, fontWeight: FontWeight.w600),
            decoration: InputDecoration(
              hintText: hint,
              hintStyle: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: NbColors.mutedText.withValues(alpha: 0.7),
                  ),
              filled: true,
              fillColor: enabled ? NbColors.surface : NbColors.paper,
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 14,
                vertical: 14,
              ),
              constraints: const BoxConstraints(minHeight: NbSpacing.minTouch),
              prefixIcon: prefixIcon,
              prefixIconConstraints: prefixIconConstraints,
              suffixIcon: suffixIcon,
              border: border,
              enabledBorder: border,
              focusedBorder: border.copyWith(
                borderSide: const BorderSide(
                  color: NbColors.cobalt,
                  width: NbSpacing.borderWidth,
                ),
              ),
              errorBorder: errorBorder,
              focusedErrorBorder: errorBorder,
              errorText: errorText,
              helperText: helperText,
              errorStyle: const TextStyle(
                color: NbColors.dangerText,
                fontWeight: FontWeight.w700,
                fontSize: 12.5,
              ),
            ),
          ),
        ),
      ],
    );
  }
}
