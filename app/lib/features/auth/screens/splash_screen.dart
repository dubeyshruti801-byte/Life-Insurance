import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/theme/nb_tokens.dart';
import '../../../shared/widgets/nb_widgets.dart';
import '../providers/auth_provider.dart';

class SplashScreen extends ConsumerStatefulWidget {
  const SplashScreen({super.key});

  @override
  ConsumerState<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends ConsumerState<SplashScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(authProvider.notifier).initialize());
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: NbColors.paper,
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(NbSpacing.lg),
          child: NbAnimateEntry(
            index: 0,
            child: NbCard(
              color: NbColors.marigold,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: NbColors.cobalt,
                    borderRadius: NbRadii.controlRadius,
                    border: Border.all(
                      color: NbColors.ink,
                      width: NbSpacing.borderWidth,
                    ),
                  ),
                  child: const Icon(
                    LucideIcons.shieldCheck,
                    size: 40,
                    color: NbColors.surface,
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  'Life Insurance',
                  style: Theme.of(context).textTheme.displayMedium,
                ),
                const SizedBox(height: 6),
                Text(
                  'Checking your active session…',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 16),
                const SizedBox(
                  width: 28,
                  height: 28,
                  child: CircularProgressIndicator(
                    strokeWidth: 3,
                    color: NbColors.ink,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
    );
  }
}
