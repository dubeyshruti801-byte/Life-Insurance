'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ShieldCheck, Lock, FileCheck2, ArrowDown, Smartphone, Monitor } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { formatINR } from '@/lib/format';
import {
  Accordion,
  Breakdown,
  Button,
  Card,
  DateField,
  MoneyField,
  Select,
  StatusChip,
  Tabs,
  Toggle,
} from '@/components/ui';

const LifeLineCanvas = dynamic(() => import('@/components/landing/LifeLineCanvas'), {
  ssr: false,
  loading: () => <div className="h-full w-full rounded-[24px] nb-border bg-[#EEF3FF]" />,
});

const MILESTONES = [
  { title: '1. Quote', desc: 'Exact age-band rate, term factor, rebate, and modal loading.' },
  { title: '2. Proposal', desc: 'Proposer KYC + 1–3 nominees totaling 100% in one transaction.' },
  { title: '3. Issue', desc: 'Underwriter approval + first receipt → idempotent policy & schedule.' },
  { title: '4. Premiums', desc: 'Whole instalments only, oldest due first, non-destructive reversals.' },
  { title: '5. Loan', desc: 'Up to 80% of surrender value at 10% p.a. simple interest.' },
  { title: '6. Maturity / Claim', desc: 'On-time yearly bonus, terminal bonus, or nominee split.' },
];

const ROLE_TABS = [
  { key: 'ADMIN', label: 'Admin', desc: 'Configure plans, age-band rates, users, access requests, and advance the Time Machine business date.' },
  { key: 'UNDERWRITER', label: 'Underwriter', desc: 'Approve or decline proposals, issue policies idempotently, and decide policy revivals.' },
  { key: 'CASHIER', label: 'Cashier', desc: 'Collect first premiums, renewal receipts, revival payments, and execute audit-safe reversals.' },
  { key: 'CLAIMS_OFFICER', label: 'Claims Officer', desc: 'Investigate early claims, manage deceased nominees, approve surrenders, loans, and death payouts.' },
  { key: 'AGENT', label: 'Agent', desc: 'Onboard proposers, submit 4-step proposals, track customer dues, and register death claims.' },
  { key: 'CUSTOMER', label: 'Customer', desc: 'View policy schedules, pay dues, request revivals/surrenders, and apply for policy loans.' },
];

export default function LandingPage() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [daysPastDue, setDaysPastDue] = useState(10);
  const [activeRole, setActiveRole] = useState('ADMIN');

  // Public quote state
  const [planId, setPlanId] = useState('');
  const [dob, setDob] = useState('1996-06-15');
  const [sumAssured, setSumAssured] = useState(1000000);
  const [termYears, setTermYears] = useState(15);
  const [paymentMode, setPaymentMode] = useState('MONTHLY');
  const [tobaccoUse, setTobaccoUse] = useState(false);

  const { data: plansData } = useQuery({
    queryKey: ['plans', 'public'],
    queryFn: async () => {
      try {
        return await apiFetch('/plans/public', { skipAuthRedirect: true });
      } catch {
        return { items: [] };
      }
    },
  });

  const plans = plansData?.items || [];
  useEffect(() => {
    if (!planId && plans.length) setPlanId(String(plans[0].id));
  }, [plans, planId]);

  useEffect(() => {
    const onScroll = () => {
      const h = Math.max(1, window.innerHeight * 2.2);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / h)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const quoteMut = useMutation({
    mutationFn: () =>
      apiFetch('/quotes/public', {
        method: 'POST',
        body: {
          planId: Number(planId),
          dateOfBirth: dob,
          sumAssured: Number(sumAssured),
          termYears: Number(termYears),
          paymentMode,
          tobaccoUse,
        },
        skipAuthRedirect: true,
      }),
  });

  const simStatus =
    daysPastDue === 0
      ? 'IN_FORCE'
      : daysPastDue <= 30
      ? 'IN_GRACE'
      : daysPastDue <= 730
      ? 'LAPSED'
      : 'PAID_UP';

  return (
    <div className="min-h-screen bg-[#EEF3FF]">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b-3 border-black bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full nb-border bg-[#FFC229] font-display font-extrabold">
              LI
            </span>
            <span className="font-display text-xl font-extrabold">LifeGuard</span>
          </div>
          <nav className="hidden md:flex items-center gap-5 text-sm font-bold">
            <a href="#lifecycle" className="hover:underline">Lifecycle</a>
            <a href="#plans" className="hover:underline">Plans</a>
            <a href="#roles" className="hover:underline">Roles</a>
            <a href="#faq" className="hover:underline">FAQ</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link href="/register"><Button size="sm" variant="secondary">Request access</Button></Link>
            <Link href="/login"><Button size="sm">Sign in</Button></Link>
          </div>
        </div>
        <div className="h-1 bg-[#2B4EFF] transition-all" style={{ width: `${Math.round(scrollProgress * 100)}%` }} />
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 space-y-20">
        {/* 1. Hero + Live Quote over 3D Life Line */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex rounded-full nb-border bg-[#FFC229] px-3.5 py-1 text-xs font-extrabold uppercase">
              Policy Lifecycle Platform
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-tight">
              Every rupee, date, and claim — exact for 30 years.
            </h1>
            <p className="text-base text-black/80">
              Quote to Proposal, Issue, Collection, Grace, Revival, Loan, Surrender, Maturity, and Death Claim — powered by deterministic server-side rules.
            </p>
            <div className="h-56 w-full rounded-[24px] nb-border nb-shadow bg-white overflow-hidden">
              <LifeLineCanvas progress={scrollProgress} />
            </div>
            <a href="#lifecycle" className="inline-flex items-center gap-2 text-sm font-bold text-[#2B4EFF]">
              <ArrowDown className="h-4 w-4" /> Explore the 6 lifecycle stages
            </a>
          </div>

          <div className="lg:col-span-6">
            <Card title="Instant Public Quote" subtitle="Live calculation (BR-01 to BR-04) — stores nothing">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  quoteMut.mutate();
                }}
                className="space-y-3.5"
              >
                <Select
                  label="Plan"
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                  options={
                    plans.length
                      ? plans.map((p) => ({ value: String(p.id), label: `${p.name} (${p.planType})` }))
                      : [{ value: '', label: 'Start backend + seed to load plans' }]
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <DateField label="Date of birth" value={dob} onChange={(e) => setDob(e.target.value)} />
                  <MoneyField label="Sum Assured" value={sumAssured} onChange={(e) => setSumAssured(e.target.value)} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select
                    label="Term (Years)"
                    value={String(termYears)}
                    onChange={(e) => setTermYears(Number(e.target.value))}
                    options={[10, 15, 20, 25, 30].map((t) => ({ value: String(t), label: `${t} years` }))}
                  />
                  <Select
                    label="Payment Mode"
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                    options={[
                      { value: 'YEARLY', label: 'Yearly' },
                      { value: 'HALF_YEARLY', label: 'Half-Yearly' },
                      { value: 'QUARTERLY', label: 'Quarterly' },
                      { value: 'MONTHLY', label: 'Monthly' },
                    ]}
                  />
                </div>
                <Toggle label="Tobacco / Smoker (+25%)" checked={tobaccoUse} onChange={setTobaccoUse} />
                <Button type="submit" loading={quoteMut.isPending} disabled={!planId} className="w-full">
                  Calculate premium
                </Button>
              </form>

              {quoteMut.data && (
                <div className="mt-4 rounded-[18px] nb-border bg-[#2EE6A6]/35 p-4">
                  {quoteMut.data.ok ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold">Annual: {formatINR(quoteMut.data.annualPremium)}</div>
                        <div className="font-display text-2xl font-extrabold tabular-money">
                          {formatINR(quoteMut.data.installmentPremium)} / instalment
                        </div>
                      </div>
                      <StatusChip status="IN_FORCE" label={`Age ${quoteMut.data.age}`} />
                    </div>
                  ) : (
                    <div className="text-sm font-bold text-[#D62828]">{(quoteMut.data.errors || []).join('; ')}</div>
                  )}
                </div>
              )}
            </Card>
          </div>
        </section>

        {/* 2. How a policy lives */}
        <section id="lifecycle" className="space-y-6">
          <h2 className="font-display text-3xl font-extrabold">How a policy lives</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {MILESTONES.map((m) => (
              <Card key={m.title} title={m.title}>
                <p className="text-sm text-black/80">{m.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* 3. Grace, lapse and revival interactive slider */}
        <section>
          <Card title="Grace, Lapse & Revival Simulator" subtitle="Slide days past due date to see how status rules respond (BR-08, BR-09)" tone="marigold">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-display text-xl font-extrabold">{daysPastDue} days overdue</span>
                <StatusChip status={simStatus} />
              </div>
              <input
                type="range"
                min={0}
                max={800}
                value={daysPastDue}
                onChange={(e) => setDaysPastDue(Number(e.target.value))}
                className="w-full accent-black"
              />
              <p className="text-sm font-medium">
                {daysPastDue === 0 && 'Paid on schedule — policy remains IN FORCE.'}
                {daysPastDue > 0 && daysPastDue <= 30 && 'Inside 30-day grace (15 days for monthly) — full cover continues.'}
                {daysPastDue > 30 && daysPastDue <= 730 && 'Past grace with < 3 years paid — policy lapses; revivable within 2 years with 9% p.a. simple interest.'}
                {daysPastDue > 730 && 'With 3+ years paid, policy converts to PAID-UP with reduced sum assured instead of lapsing.'}
              </p>
            </div>
          </Card>
        </section>

        {/* 4. Plans */}
        <section id="plans" className="space-y-6">
          <h2 className="font-display text-3xl font-extrabold">Available Plans</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(plans.length
              ? plans
              : [
                  { id: 1, name: 'Secure Endowment', planType: 'ENDOWMENT', minEntryAge: 18, maxEntryAge: 55, minTerm: 5, maxTerm: 30, minSumAssured: 100000, maxSumAssured: 10000000, bonusRatePer1000: 45 },
                  { id: 2, name: 'Shield Term', planType: 'TERM', minEntryAge: 18, maxEntryAge: 55, minTerm: 5, maxTerm: 30, minSumAssured: 500000, maxSumAssured: 20000000, bonusRatePer1000: 0 },
                ]
            ).map((p) => (
              <Card key={p.id} title={p.name} subtitle={p.planType} tone={p.planType === 'ENDOWMENT' ? 'mint' : 'lilac'}>
                <p className="text-sm font-medium">
                  Entry age {p.minEntryAge}–{p.maxEntryAge} yrs · Term {p.minTerm}–{p.maxTerm} yrs · Sum Assured {formatINR(p.minSumAssured)} – {formatINR(p.maxSumAssured)}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* 5. Your premium, explained */}
        <section className="space-y-4">
          <h2 className="font-display text-3xl font-extrabold">Your premium, explained (AC-1)</h2>
          <Breakdown
            title="Example: Age 30, ₹10,00,000 Endowment, 15 years, Monthly"
            steps={[
              { label: 'Base premium (1,000 × ₹4.50)', rule: 'BR-02 age band 26–35', value: 4500 },
              { label: 'Term factor (11–20 yrs = 1.00)', rule: 'BR-02', value: 0 },
              { label: 'High Sum Assured rebate (≥ ₹10,00,000)', rule: 'BR-03 (₹0.20 / 1,000)', value: -200 },
              { label: 'Annual premium', rule: 'BR-02–03', value: 4300 },
              { label: 'Monthly modal loading (+6% / 12)', rule: 'BR-04', value: 379.83 },
            ]}
            totalLabel="Monthly Instalment"
            totalAmount={379.83}
          />
        </section>

        {/* 6. Built for six roles */}
        <section id="roles" className="space-y-5">
          <h2 className="font-display text-3xl font-extrabold">Built for six roles</h2>
          <Tabs
            items={ROLE_TABS.map((r) => ({ key: r.key, label: r.label }))}
            activeKey={activeRole}
            onChange={setActiveRole}
          />
          <Card title={ROLE_TABS.find((r) => r.key === activeRole)?.label}>
            <p className="text-base font-medium">{ROLE_TABS.find((r) => r.key === activeRole)?.desc}</p>
          </Card>
        </section>

        {/* 7. Web and mobile + security */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card title="Web Portal & Mobile App" tone="surface">
            <div className="flex items-center gap-4 text-sm font-medium">
              <Monitor className="h-8 w-8 shrink-0" />
              <span>Next.js 16 portal for all 6 roles with httpOnly session cookies.</span>
            </div>
            <div className="mt-3 flex items-center gap-4 text-sm font-medium">
              <Smartphone className="h-8 w-8 shrink-0" />
              <span>Flutter app for Customers and Agents sharing the exact same APIs.</span>
            </div>
          </Card>
          <Card title="Bank-Grade Controls" tone="paper">
            <ul className="space-y-2 text-sm font-semibold">
              <li className="flex items-center gap-2"><Lock className="h-4 w-4" /> 5 wrong passwords lock account for 15 minutes; 30-min idle timeout</li>
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Server-side role & record scoping (404 on out-of-scope IDs)</li>
              <li className="flex items-center gap-2"><FileCheck2 className="h-4 w-4" /> Full auditLogs trail + transactional SELECT ... FOR UPDATE</li>
            </ul>
          </Card>
        </section>

        {/* 8. FAQ, CTA, Footer */}
        <section id="faq" className="space-y-6">
          <h2 className="font-display text-3xl font-extrabold">Frequently Asked Questions</h2>
          <Accordion
            items={[
              { title: 'Can I pay a partial instalment?', content: 'No. Under BR-07, payments must equal one or more exact whole instalments, allocated oldest due first.' },
              { title: 'What happens if a policy lapses after 3+ years?', content: 'Under BR-11, policies with 3 or more full years paid convert to PAID-UP with a proportionate sum assured instead of lapsing.' },
              { title: 'How do death claims handle open loans?', content: 'Loan principal plus simple interest accrued to the decision date is deducted before splitting the net payout across surviving nominees.' },
            ]}
          />

          <Card tone="cobalt" className="text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-extrabold">Ready to explore the live portal?</h3>
                <p className="text-sm text-white/85">Sign in with any demo role or request access.</p>
              </div>
              <div className="flex gap-3">
                <Link href="/register"><Button variant="accent">Request access</Button></Link>
                <Link href="/login"><Button variant="secondary">Sign in</Button></Link>
              </div>
            </div>
          </Card>
        </section>
      </main>

      <footer className="border-t-3 border-black bg-white py-6 text-center text-sm font-semibold">
        LifeGuard Policy Lifecycle System · Built with Express 5, MySQL 8, Next.js 16 & Flutter
      </footer>
    </div>
  );
}
