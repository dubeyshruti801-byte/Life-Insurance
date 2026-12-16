import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'core/router/app_router.dart';
import 'core/theme/nb_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  LucideIcons.forceCompileTimeTreeShaking();
  runApp(const ProviderScope(child: LifeInsuranceApp()));
}

class LifeInsuranceApp extends ConsumerWidget {
  const LifeInsuranceApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(appRouterProvider);
    return MaterialApp.router(
      title: 'Life Insurance',
      debugShowCheckedModeBanner: false,
      theme: buildNbTheme(),
      routerConfig: router,
    );
  }
}
