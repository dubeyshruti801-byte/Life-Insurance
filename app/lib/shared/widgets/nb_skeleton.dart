import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../core/theme/nb_tokens.dart';
import 'nb_card.dart';

class NbSkeleton extends StatelessWidget {
  final int count;
  final double height;

  const NbSkeleton({
    super.key,
    this.count = 3,
    this.height = 96,
  });

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    return Column(
      children: List.generate(count, (i) {
        final box = Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: NbCard(
            color: NbColors.surface,
            child: SizedBox(
              height: height,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    height: 16,
                    width: 160,
                    decoration: BoxDecoration(
                      color: NbColors.paper,
                      borderRadius: NbRadii.pillRadius,
                    ),
                  ),
                  Container(
                    height: 14,
                    width: double.infinity,
                    decoration: BoxDecoration(
                      color: NbColors.paper,
                      borderRadius: NbRadii.pillRadius,
                    ),
                  ),
                  Container(
                    height: 14,
                    width: 210,
                    decoration: BoxDecoration(
                      color: NbColors.paper,
                      borderRadius: NbRadii.pillRadius,
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
        if (reduceMotion) return box;
        return box
            .animate(onPlay: (c) => c.repeat(reverse: true))
            .fade(begin: 0.55, end: 1.0, duration: 650.ms);
      }),
    );
  }
}
