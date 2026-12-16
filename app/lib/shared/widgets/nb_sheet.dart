import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/theme/nb_tokens.dart';

/// Shows a Rounded Neubrutalist modal bottom sheet with 3px ink border.
Future<T?> showNbSheet<T>({
  required BuildContext context,
  required String title,
  required Widget child,
}) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => Container(
      decoration: const BoxDecoration(
        color: NbColors.surface,
        borderRadius: BorderRadius.only(
          topLeft: Radius.circular(NbRadii.card),
          topRight: Radius.circular(NbRadii.card),
        ),
        border: Border(
          top: BorderSide(color: NbColors.ink, width: NbSpacing.borderWidth),
          left: BorderSide(color: NbColors.ink, width: NbSpacing.borderWidth),
          right: BorderSide(color: NbColors.ink, width: NbSpacing.borderWidth),
        ),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: EdgeInsets.only(
            left: NbSpacing.md,
            right: NbSpacing.md,
            top: NbSpacing.md,
            bottom: MediaQuery.viewInsetsOf(ctx).bottom + NbSpacing.md,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        title,
                        style: Theme.of(ctx).textTheme.headlineMedium,
                      ),
                    ),
                    IconButton(
                      onPressed: () => Navigator.of(ctx).pop(),
                      icon: const Icon(LucideIcons.x, color: NbColors.ink),
                    ),
                  ],
                ),
                const Divider(),
                child,
              ],
            ),
          ),
        ),
      ),
    ),
  );
}
