import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../../core/theme/nb_tokens.dart';

class LifeLineMilestone {
  final String label;
  final String ruleTag;
  final Color color;

  const LifeLineMilestone({
    required this.label,
    required this.ruleTag,
    required this.color,
  });
}

const kLifeLineMilestones = [
  LifeLineMilestone(label: 'Quote', ruleTag: 'BR-01', color: NbColors.marigold),
  LifeLineMilestone(label: 'Proposal', ruleTag: 'BR-05', color: NbColors.sage),
  LifeLineMilestone(label: 'Issue', ruleTag: 'BR-06', color: NbColors.sky),
  LifeLineMilestone(label: 'Premiums', ruleTag: 'BR-07', color: NbColors.mint),
  LifeLineMilestone(label: 'Loan', ruleTag: 'BR-13', color: NbColors.peach),
  LifeLineMilestone(label: 'Maturity', ruleTag: 'BR-10', color: NbColors.lilac),
];

/// Isometric 3D-style "Life Line" chunky neubrutalist road canvas.
/// Renders 6 extruded milestone blocks connected by a rounded winding track
/// and moves a cobalt/marigold traveller marker along `progress` (0.0..1.0).
class LifeLineRoadWidget extends StatelessWidget {
  final double progress;
  final int activeIndex;
  final ValueChanged<int>? onMilestoneTap;

  const LifeLineRoadWidget({
    super.key,
    required this.progress,
    required this.activeIndex,
    this.onMilestoneTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: NbColors.creamAlt,
        borderRadius: NbRadii.cardRadius,
        border: Border.all(
          color: NbColors.ink,
          width: NbSpacing.borderWidth,
        ),
        boxShadow: const [NbShadows.resting],
      ),
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 8,
            runSpacing: 6,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: NbColors.softCobalt,
                  borderRadius: NbRadii.pillRadius,
                  border: Border.all(color: NbColors.ink, width: 2),
                ),
                child: const Text(
                  '3D Policy Life Line',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w800,
                    color: NbColors.ink,
                  ),
                ),
              ),
              Text(
                'Milestone ${activeIndex + 1}/6: ${kLifeLineMilestones[activeIndex].label}',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: NbColors.ink,
                      fontWeight: FontWeight.w800,
                    ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          SizedBox(
            height: 158,
            child: LayoutBuilder(
              builder: (context, constraints) {
                return GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTapUp: (details) {
                    if (onMilestoneTap == null) return;
                    final idx = _hitTestMilestone(
                      details.localPosition,
                      constraints.biggest,
                    );
                    if (idx != null) onMilestoneTap!(idx);
                  },
                  child: CustomPaint(
                    size: constraints.biggest,
                    painter: _LifeLinePainter(
                      progress: progress.clamp(0.0, 1.0),
                      activeIndex: activeIndex.clamp(0, kLifeLineMilestones.length - 1),
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            alignment: WrapAlignment.center,
            children: List.generate(kLifeLineMilestones.length, (i) {
              final m = kLifeLineMilestones[i];
              final selected = i == activeIndex;
              return InkWell(
                onTap: () => onMilestoneTap?.call(i),
                borderRadius: NbRadii.pillRadius,
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: selected ? m.color : NbColors.surface,
                    borderRadius: NbRadii.pillRadius,
                    border: Border.all(
                      color: NbColors.ink,
                      width: selected ? 2.5 : 2,
                    ),
                    boxShadow: selected ? const [NbShadows.pressed] : null,
                  ),
                  child: Text(
                    '${i + 1}. ${m.label}',
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                      color: NbColors.ink,
                    ),
                  ),
                ),
              );
            }),
          ),
        ],
      ),
    );
  }

  int? _hitTestMilestone(Offset pos, Size size) {
    final centers = _LifeLinePainter.computeNodeCenters(size);
    double bestDist = 42.0;
    int? bestIdx;
    for (var i = 0; i < centers.length; i++) {
      final d = (pos - centers[i]).distance;
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }
}

class _LifeLinePainter extends CustomPainter {
  final double progress;
  final int activeIndex;

  const _LifeLinePainter({
    required this.progress,
    required this.activeIndex,
  });

  static List<Offset> computeNodeCenters(Size size) {
    final w = size.width;
    final h = size.height;
    final leftPad = math.max(30.0, w * 0.08);
    final rightPad = math.max(30.0, w * 0.08);
    final span = math.max(60.0, w - leftPad - rightPad);

    return List.generate(kLifeLineMilestones.length, (i) {
      final t = i / (kLifeLineMilestones.length - 1);
      final x = leftPad + span * t;
      // Gentle winding isometric road curve across height
      final wave = math.sin(t * math.pi * 2.1) * (h * 0.16);
      final y = (h * 0.54) - wave;
      return Offset(x, y);
    });
  }

  @override
  void paint(Canvas canvas, Size size) {
    final centers = computeNodeCenters(size);

    // Build smooth winding road path
    final roadPath = Path()..moveTo(centers.first.dx, centers.first.dy);
    for (var i = 0; i < centers.length - 1; i++) {
      final p0 = centers[i];
      final p1 = centers[i + 1];
      final midX = (p0.dx + p1.dx) / 2;
      roadPath.cubicTo(midX, p0.dy, midX, p1.dy, p1.dx, p1.dy);
    }

    // Extruded 3D shadow ribbon beneath the road
    final roadDepthPaint = Paint()
      ..color = NbColors.ink
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeWidth = 22;
    canvas.save();
    canvas.translate(0, 8);
    canvas.drawPath(roadPath, roadDepthPaint);
    canvas.restore();

    // Thick ink road outline
    final roadBorderPaint = Paint()
      ..color = NbColors.ink
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeWidth = 22;
    canvas.drawPath(roadPath, roadBorderPaint);

    // Cream pastel road top surface
    final roadSurfacePaint = Paint()
      ..color = NbColors.surface
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeWidth = 16;
    canvas.drawPath(roadPath, roadSurfacePaint);

    // Center dashed guideline along the road
    final dashPaint = Paint()
      ..color = NbColors.cobalt.withValues(alpha: 0.45)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5
      ..strokeCap = StrokeCap.round;
    for (final metric in roadPath.computeMetrics()) {
      for (double dist = 0; dist < metric.length; dist += 14) {
        final sub = metric.extractPath(dist, math.min(dist + 7, metric.length));
        canvas.drawPath(sub, dashPaint);
      }
    }

    // Draw each 3D chunky toon milestone block
    for (var i = 0; i < centers.length; i++) {
      final c = centers[i];
      final m = kLifeLineMilestones[i];
      final isCurrent = i == activeIndex;
      final bw = isCurrent ? 44.0 : 38.0;
      final bh = isCurrent ? 28.0 : 24.0;
      final depth = isCurrent ? 10.0 : 7.0;

      // Extruded 3D bottom face
      final bottomRect = RRect.fromRectAndRadius(
        Rect.fromCenter(center: c + Offset(3, depth), width: bw, height: bh),
        const Radius.circular(10),
      );
      canvas.drawRRect(bottomRect, Paint()..color = NbColors.ink);

      // Top face
      final topRect = RRect.fromRectAndRadius(
        Rect.fromCenter(center: c, width: bw, height: bh),
        const Radius.circular(10),
      );
      canvas.drawRRect(topRect, Paint()..color = m.color);
      canvas.drawRRect(
        topRect,
        Paint()
          ..color = NbColors.ink
          ..style = PaintingStyle.stroke
          ..strokeWidth = isCurrent ? 3.0 : 2.3,
      );

      // Milestone short code inside block
      final tp = TextPainter(
        text: TextSpan(
          text: m.label.substring(0, math.min(4, m.label.length)).toUpperCase(),
          style: const TextStyle(
            color: NbColors.ink,
            fontSize: 9.5,
            fontWeight: FontWeight.w900,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, c - Offset(tp.width / 2, tp.height / 2));
    }

    // Animated scroll-synced traveller marker along the path
    final metrics = roadPath.computeMetrics().toList();
    if (metrics.isNotEmpty) {
      final metric = metrics.first;
      final target = metric.getTangentForOffset(metric.length * progress);
      if (target != null) {
        final markerCenter = target.position - const Offset(0, 22);
        // Pointer stem
        canvas.drawLine(
          target.position - const Offset(0, 8),
          markerCenter,
          Paint()
            ..color = NbColors.ink
            ..strokeWidth = 3,
        );
        // 3D shadow pill
        canvas.drawCircle(
          markerCenter + const Offset(2.5, 3),
          11,
          Paint()..color = NbColors.ink,
        );
        // Cobalt beacon circle
        canvas.drawCircle(markerCenter, 11, Paint()..color = NbColors.cobalt);
        canvas.drawCircle(
          markerCenter,
          11,
          Paint()
            ..color = NbColors.ink
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2.5,
        );
        // Inner warm cream highlight dot
        canvas.drawCircle(markerCenter, 4, Paint()..color = NbColors.marigold);
      }
    }
  }

  @override
  bool shouldRepaint(covariant _LifeLinePainter oldDelegate) {
    return oldDelegate.progress != progress || oldDelegate.activeIndex != activeIndex;
  }
}
