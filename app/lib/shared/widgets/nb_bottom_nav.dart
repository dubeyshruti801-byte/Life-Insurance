import 'package:flutter/material.dart';
import '../../core/theme/nb_tokens.dart';

class NbNavDestination {
  final String label;
  final IconData icon;

  const NbNavDestination({required this.label, required this.icon});
}

/// 5-slot Rounded Neubrutalist bottom navigation bar with >= 48px targets
/// and safe-area inset handling, safe at 360px phone widths.
class NbBottomNav extends StatelessWidget {
  final int currentIndex;
  final List<NbNavDestination> destinations;
  final ValueChanged<int> onTap;

  const NbBottomNav({
    super.key,
    required this.currentIndex,
    required this.destinations,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: NbColors.surface,
        border: Border(
          top: BorderSide(color: NbColors.ink, width: NbSpacing.borderWidth),
        ),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
          child: Row(
            children: List.generate(destinations.length, (i) {
              final item = destinations[i];
              final selected = i == currentIndex;
              return Expanded(
                child: InkWell(
                  onTap: () => onTap(i),
                  borderRadius: NbRadii.controlRadius,
                  child: Container(
                    constraints: const BoxConstraints(
                      minHeight: NbSpacing.minTouch,
                    ),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 4,
                      vertical: 6,
                    ),
                    decoration: selected
                        ? BoxDecoration(
                            color: NbColors.marigold,
                            borderRadius: NbRadii.controlRadius,
                            border: Border.all(
                              color: NbColors.ink,
                              width: 2.5,
                            ),
                            boxShadow: const [NbShadows.pressed],
                          )
                        : null,
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          item.icon,
                          size: 20,
                          color: NbColors.ink,
                        ),
                        const SizedBox(height: 3),
                        Text(
                          item.label,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                fontSize: 11,
                                color: NbColors.ink,
                                fontWeight: selected
                                    ? FontWeight.w800
                                    : FontWeight.w600,
                              ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
      ),
    );
  }
}
