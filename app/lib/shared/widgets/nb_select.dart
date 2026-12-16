import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/theme/nb_tokens.dart';

class NbSelectOption<T> {
  final T value;
  final String label;
  final String? subtitle;

  const NbSelectOption({
    required this.value,
    required this.label,
    this.subtitle,
  });
}

/// Rounded Neubrutalist select dropdown with 16px radius, 3px ink border,
/// and >= 48px tap height.
class NbSelect<T> extends StatelessWidget {
  final String label;
  final T? value;
  final List<NbSelectOption<T>> options;
  final ValueChanged<T?> onChanged;
  final String? hint;
  final String? errorText;
  final FormFieldValidator<T>? validator;

  const NbSelect({
    super.key,
    required this.label,
    required this.value,
    required this.options,
    required this.onChanged,
    this.hint,
    this.errorText,
    this.validator,
  });

  @override
  Widget build(BuildContext context) {
    final effectiveValue = options.any((o) => o.value == value) ? value : null;
    final border = OutlineInputBorder(
      borderRadius: NbRadii.controlRadius,
      borderSide: const BorderSide(
        color: NbColors.ink,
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
          child: DropdownButtonFormField<T>(
            key: ValueKey('nb_select_${label}_$effectiveValue'),
            initialValue: effectiveValue,
            validator: validator,
            isExpanded: true,
            icon: const Icon(
              LucideIcons.chevronDown,
              size: 18,
              color: NbColors.ink,
            ),
            decoration: InputDecoration(
              hintText: hint,
              filled: true,
              fillColor: NbColors.surface,
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 14,
                vertical: 12,
              ),
              constraints: const BoxConstraints(minHeight: NbSpacing.minTouch),
              border: border,
              enabledBorder: border,
              focusedBorder: border.copyWith(
                borderSide: const BorderSide(
                  color: NbColors.cobalt,
                  width: NbSpacing.borderWidth,
                ),
              ),
              errorText: errorText,
            ),
            items: options
                .map(
                  (o) => DropdownMenuItem<T>(
                    value: o.value,
                    child: Text(
                      o.label,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                    ),
                  ),
                )
                .toList(),
            onChanged: onChanged,
          ),
        ),
      ],
    );
  }
}
