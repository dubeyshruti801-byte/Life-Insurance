import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/theme/nb_tokens.dart';
import 'nb_button.dart';
import 'nb_card.dart';

class NbEmpty extends StatelessWidget {
  final String title;
  final String message;
  final IconData icon;
  final String? actionLabel;
  final VoidCallback? onAction;

  const NbEmpty({
    super.key,
    required this.title,
    required this.message,
    this.icon = LucideIcons.inbox,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return NbCard(
      color: NbColors.surface,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: NbColors.paper,
              shape: BoxShape.circle,
              border: Border.all(
                color: NbColors.ink,
                width: NbSpacing.borderWidth,
              ),
            ),
            child: Icon(icon, size: 28, color: NbColors.ink),
          ),
          const SizedBox(height: 12),
          Text(
            title,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 6),
          Text(
            message,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: NbColors.mutedText,
                ),
          ),
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(height: 14),
            NbButton(
              label: actionLabel!,
              onPressed: onAction,
              fullWidth: false,
            ),
          ],
        ],
      ),
    );
  }
}

class NbErrorState extends StatelessWidget {
  final String message;
  final bool isOffline;
  final VoidCallback? onRetry;

  const NbErrorState({
    super.key,
    required this.message,
    this.isOffline = false,
    this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return NbCard(
      color: NbColors.coral.withValues(alpha: 0.14),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: NbColors.coral,
              shape: BoxShape.circle,
              border: Border.all(
                color: NbColors.ink,
                width: NbSpacing.borderWidth,
              ),
            ),
            child: Icon(
              isOffline ? LucideIcons.wifiOff : LucideIcons.triangleAlert,
              size: 24,
              color: NbColors.ink,
            ),
          ),
          const SizedBox(height: 10),
          Text(
            isOffline ? 'Connection issue' : 'Something went wrong',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 6),
          Text(
            message,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          if (onRetry != null) ...[
            const SizedBox(height: 14),
            NbButton(
              label: 'Try again',
              icon: LucideIcons.refreshCw,
              onPressed: onRetry,
              fullWidth: false,
            ),
          ],
        ],
      ),
    );
  }
}
