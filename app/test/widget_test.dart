import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:life_insurance_app/core/theme/nb_theme.dart';
import 'package:life_insurance_app/features/auth/screens/login_screen.dart';
import 'package:life_insurance_app/features/auth/screens/register_screen.dart';
import 'package:life_insurance_app/features/home/screens/portal_shell.dart';
import 'package:life_insurance_app/shared/widgets/nb_widgets.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

void main() {
  setUpAll(() {
    GoogleFonts.config.allowRuntimeFetching = false;
  });

  Widget wrap(Widget child, {Size size = const Size(360, 800)}) {
    return ProviderScope(
      child: MediaQuery(
        data: MediaQueryData(size: size, disableAnimations: true),
        child: MaterialApp(
          theme: buildNbTheme(),
          home: child,
        ),
      ),
    );
  }

  testWidgets('Neubrutalist kit renders without overflow at 360px phone width',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    await tester.pumpWidget(
      wrap(
        Scaffold(
          bottomNavigationBar: NbBottomNav(
            currentIndex: 0,
            destinations: PortalShell.customerDestinations,
            onTap: (_) {},
          ),
          body: SingleChildScrollView(
            child: NbResponsiveContainer(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const NbStatCard(
                    label: 'Active cover',
                    value: '₹10,00,000.00',
                    icon: LucideIcons.shieldCheck,
                  ),
                  const SizedBox(height: 12),
                  const NbChip(status: 'IN_FORCE'),
                  const SizedBox(height: 12),
                  const NbBreakdown(
                    steps: [
                      NbBreakdownStep(
                        ruleCode: 'BR-12',
                        label: 'SSV',
                        value: '₹1,37,812.50',
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  const NbTimeline(
                    items: [
                      NbTimelineItem(
                        fromStatus: 'IN_FORCE',
                        toStatus: 'LAPSED',
                        reason: 'Unpaid after grace',
                        businessDate: '2026-12-01',
                        userName: 'System',
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  const NbReportList(
                    report: NbReportData(
                      columns: [
                        NbReportColumn(
                            key: 'policyNumber', label: 'Policy', type: 'text'),
                        NbReportColumn(
                            key: 'amount', label: 'Amount', type: 'money'),
                      ],
                      rows: [
                        {'policyNumber': 'LI000001', 'amount': 4300},
                      ],
                      totals: {'amount': 4300},
                    ),
                  ),
                  const SizedBox(height: 12),
                  const NbMoneyField(label: 'Sum assured'),
                  const SizedBox(height: 12),
                  NbButton(
                    label: 'Record payment',
                    onPressed: () {},
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('₹10,00,000.00'), findsOneWidget);
    expect(find.text('In Force'), findsNWidgets(2));
    expect(find.text('Show your working'), findsOneWidget);
    expect(find.text('Home'), findsOneWidget);
    expect(find.text('More'), findsOneWidget);

    await tester.tap(find.text('Show your working'));
    await tester.pumpAndSettle();
    expect(find.text('BR-12'), findsOneWidget);
    expect(find.text('₹1,37,812.50'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Agent bottom nav renders cleanly at 360px and 1440px',
      (tester) async {
    for (final size in const [Size(360, 800), Size(1440, 900)]) {
      await tester.binding.setSurfaceSize(size);
      await tester.pumpWidget(
        wrap(
          Scaffold(
            bottomNavigationBar: NbBottomNav(
              currentIndex: 1,
              destinations: PortalShell.agentDestinations,
              onTap: (_) {},
            ),
            body: NbResponsiveContainer(
              child: NbResponsiveGrid(
                children: const [
                  NbStatCard(
                    label: 'Policies issued',
                    value: '4',
                    icon: LucideIcons.fileCheck,
                  ),
                  NbStatCard(
                    label: 'Loan outstanding',
                    value: '₹1,10,250.00',
                    icon: LucideIcons.landmark,
                  ),
                ],
              ),
            ),
          ),
          size: size,
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Customers'), findsOneWidget);
      expect(find.text('Dues'), findsOneWidget);
      expect(tester.takeException(), isNull);
    }
    await tester.binding.setSurfaceSize(null);
  });

  testWidgets('LoginScreen validates required email and password at 360px',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    await tester.pumpWidget(wrap(const LoginScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Sign in'), findsWidgets);
    await tester.tap(find.widgetWithText(NbButton, 'Sign in'));
    await tester.pumpAndSettle();

    expect(find.text('Enter your email'), findsOneWidget);
    expect(find.text('Enter your password'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('RegisterScreen validates 10-digit mobile at 768px tablet',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(768, 1024));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    await tester.pumpWidget(
      wrap(const RegisterScreen(), size: const Size(768, 1024)),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Submit access request'));
    await tester.pumpAndSettle();

    expect(find.text('Enter your full name'), findsOneWidget);
    expect(find.text('Enter a 10-digit mobile number'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
