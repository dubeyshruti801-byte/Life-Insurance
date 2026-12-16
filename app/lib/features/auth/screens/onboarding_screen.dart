import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../providers/auth_provider.dart';

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  final PageController _controller = PageController();
  int _page = 0;

  static const _pages = [
    (
      title: 'Instant transparent quotes',
      body:
          'Calculate annual and monthly premiums with clear step-by-step rule breakdowns matching the web portal.',
      icon: LucideIcons.calculator,
      color: NbColors.marigold,
    ),
    (
      title: 'Proposals, dues & revivals',
      body:
          'Agents capture proposals and nominees in 4 guided steps, track grace periods, and issue receipts on the spot.',
      icon: LucideIcons.fileCheck,
      color: NbColors.mint,
    ),
    (
      title: 'Loans, surrender & claims',
      body:
          'Customers track cover, bonus projections, surrender values, and loans; agents register death claims with checklists.',
      icon: LucideIcons.heartHandshake,
      color: NbColors.lilac,
    ),
  ];

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _finish() async {
    await ref.read(authProvider.notifier).completeOnboarding();
    if (!mounted) return;
    context.go('/landing');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: NbResponsiveContainer(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  NbChip(
                    status: 'ACTIVE',
                    labelOverride: 'Step ${_page + 1} of 3',
                    colorOverride: NbColors.surface,
                  ),
                  TextButton(
                    onPressed: _finish,
                    child: const Text(
                      'Skip',
                      style: TextStyle(
                        fontWeight: FontWeight.w800,
                        color: NbColors.ink,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              Expanded(
                child: PageView.builder(
                  controller: _controller,
                  onPageChanged: (i) => setState(() => _page = i),
                  itemCount: _pages.length,
                  itemBuilder: (context, index) {
                    final item = _pages[index];
                    return Center(
                      child: NbAnimateEntry(
                        key: ValueKey('onboard-$index'),
                        index: 0,
                        child: NbCard(
                          color: item.color,
                        padding: const EdgeInsets.all(24),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: NbColors.surface,
                                borderRadius: NbRadii.controlRadius,
                                border: Border.all(
                                  color: NbColors.ink,
                                  width: NbSpacing.borderWidth,
                                ),
                              ),
                              child: Icon(
                                item.icon,
                                size: 36,
                                color: NbColors.ink,
                              ),
                            ),
                            const SizedBox(height: 20),
                            Text(
                              item.title,
                              style: Theme.of(context).textTheme.displayMedium,
                            ),
                            const SizedBox(height: 10),
                            Text(
                              item.body,
                              style: Theme.of(context).textTheme.bodyLarge,
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
                ),
              ),
              const SizedBox(height: 16),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(_pages.length, (i) {
                  final active = i == _page;
                  return AnimatedContainer(
                    duration: const Duration(milliseconds: 180),
                    margin: const EdgeInsets.symmetric(horizontal: 5),
                    width: active ? 28 : 10,
                    height: 10,
                    decoration: BoxDecoration(
                      color: active ? NbColors.cobalt : NbColors.surface,
                      borderRadius: NbRadii.pillRadius,
                      border: Border.all(color: NbColors.ink, width: 2),
                    ),
                  );
                }),
              ),
              const SizedBox(height: 18),
              NbButton(
                label: _page == _pages.length - 1 ? 'Get started' : 'Next',
                icon: _page == _pages.length - 1
                    ? LucideIcons.arrowRight
                    : LucideIcons.chevronRight,
                onPressed: () {
                  if (_page < _pages.length - 1) {
                    _controller.nextPage(
                      duration: const Duration(milliseconds: 240),
                      curve: Curves.easeOut,
                    );
                  } else {
                    _finish();
                  }
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
