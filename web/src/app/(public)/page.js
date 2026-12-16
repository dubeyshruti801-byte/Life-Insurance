'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
  ShieldCheck,
  Lock,
  FileCheck2,
  ArrowDown,
  Smartphone,
  Monitor,
  Calculator,
  FilePlus2,
  BadgeCheck,
  Receipt,
  Landmark,
  Award,
  Sparkles,
} from 'lucide-react';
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
  { title: '1. Quote', rule: 'BR-01–04', tone: 'bg-[#FFC229]', icon: Calculator, desc: 'Exact age-band rate, term factor, high sum assured rebate, and modal loading.' },
  { title: '2. Proposal', rule: 'BR-05', tone: 'bg-[#BBA6FF]', icon: FilePlus2, desc: 'Proposer KYC plus 1–3 nominees totaling 100% submitted in one transaction.' },
  { title: '3. Issue', rule: 'BR-06', tone: 'bg-[#2EE6A6]', icon: BadgeCheck, desc: 'Underwriter decision + first receipt → idempotent policy & full schedule.' },
  { title: '4. Premiums', rule: 'BR-07–09', tone: 'bg-[#EEF3FF]', icon: Receipt, desc: 'Whole instalments only, oldest due first, non-destructive reversals.' },
  { title: '5. Loan', rule: 'BR-13', tone: 'bg-[#FFC229]', icon: Landmark, desc: 'Up to 80% of surrender value at 10% p.a. simple interest; interest paid first.' },
  { title: '6. Maturity / Claim', rule: 'BR-14–16', tone: 'bg-[#2EE6A6]', icon: Award, desc: 'On-time yearly bonus, terminal bonus, or net nominee split after loan recovery.' },
];

const sectionMotion = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.08 },
  transition: { duration: 0.24, ease: 'easeOut' },
};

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
  const [termYears, setTermYears] = useState(20);
  const [paymentMode, setPaymentMode] = useState('MONTHLY');
  const [tobaccoUse, setTobaccoUse] = useState(false);

  const { data: plansData, isError: plansError, refetch: refetchPlans } = useQuery({
    queryKey: ['plans', 'public'],
    queryFn: () => apiFetch('/plans/public', { skipAuthRedirect: true }),
    retry: 1,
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
    <div className="min-h-screen bg-[#EEF3FF] overflow-x-clip">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b-3 border-black bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full nb-border bg-[#FFC229] font-display font-extrabold">
              LI
            </span>
            <span className="font-display text-lg sm:text-xl font-extrabold truncate">LifeGuard</span>
          </div>
          <nav className="hidden md:flex items-center gap-5 text-sm font-bold">
            <a href="#lifecycle" className="hover:underline">Lifecycle</a>
            <a href="#plans" className="hover:underline">Plans</a>
            <a href="#roles" className="hover:underline">Roles</a>
            <a href="#security" className="hover:underline">Platform</a>
            <a href="#faq" className="hover:underline">FAQ</a>
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <Link href="/register"><Button size="sm" variant="secondary" className="text-xs sm:text-sm px-2.5 sm:px-3">Request access</Button></Link>
            <Link href="/login"><Button size="sm" className="text-xs sm:text-sm px-2.5 sm:px-3">Sign in</Button></Link>
          </div>
        </div>
        <nav className="flex md:hidden items-center gap-2 overflow-x-auto border-t border-black/15 bg-white px-3 py-2 text-xs font-bold">
          <a href="#lifecycle" className="shrink-0 rounded-full nb-border bg-[#EEF3FF] px-3 py-1">Lifecycle</a>
          <a href="#plans" className="shrink-0 rounded-full nb-border bg-[#EEF3FF] px-3 py-1">Plans</a>
          <a href="#roles" className="shrink-0 rounded-full nb-border bg-[#EEF3FF] px-3 py-1">Roles</a>
          <a href="#security" className="shrink-0 rounded-full nb-border bg-[#EEF3FF] px-3 py-1">Platform</a>
          <a href="#faq" className="shrink-0 rounded-full nb-border bg-[#EEF3FF] px-3 py-1">FAQ</a>
        </nav>
        <div className="h-1 max-w-full bg-[#2B4EFF] transition-all" style={{ width: `${Math.round(scrollProgress * 100)}%` }} />
      </header>

      <main className="mx-auto max-w-6xl px-3 sm:px-4 py-6 sm:py-10 space-y-14 sm:space-y-20">
        {/* 1. Hero + Live Quote over 3D Life Line */}
        <section id="quote-box" className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center scroll-mt-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: 'easeOut' }}
            className="lg:col-span-6 space-y-5 min-w-0"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full nb-border bg-[#FFC229] px-3.5 py-1 text-xs font-extrabold uppercase">
              <Sparkles className="h-3.5 w-3.5" /> Policy Lifecycle Platform
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-tight break-words">
              Every rupee, date, and claim — exact for 30 years.
            </h1>
            <p className="text-base text-black/80">
              Quote to Proposal, Issue, Collection, Grace, Revival, Loan, Surrender, Maturity, and Death Claim — powered by deterministic server-side rules.
            </p>
            <div className="h-48 sm:h-56 lg:h-64 w-full rounded-[24px] nb-border nb-shadow bg-white overflow-hidden">
              <LifeLineCanvas progress={scrollProgress} />
            </div>
            <a href="#lifecycle" className="inline-flex items-center gap-2 text-sm font-bold text-[#2B4EFF] hover:underline">
              <ArrowDown className="h-4 w-4" /> Explore the 6 lifecycle stages
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.05, ease: 'easeOut' }}
            className="lg:col-span-6 min-w-0"
          >
            <Card
              title="Instant Public Quote"
              subtitle="Live calculation (BR-01 to BR-04) — stores nothing"
              action={
                <Button
                  type="button"
                  size="sm"
                  variant="accent"
                  onClick={() => {
                    if (plans.length) setPlanId(String(plans[0].id));
                    setDob('1996-06-15');
                    setSumAssured(1000000);
                    setTermYears(20);
                    setPaymentMode('MONTHLY');
                    setTobaccoUse(false);
                  }}
                >
                  AC-1 Preset
                </Button>
              }
            >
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
                {plansError && (
                  <div className="rounded-[14px] nb-border bg-[#FFC229]/30 px-3 py-2 flex items-center justify-between gap-2 text-xs font-semibold">
                    <span>Backend plans unavailable — verify API &amp; MySQL connection.</span>
                    <button type="button" onClick={() => refetchPlans()} className="underline font-bold cursor-pointer shrink-0">
                      Retry
                    </button>
                  </div>
                )}
              </form>

              {quoteMut.isError && (
                <div className="mt-4 rounded-[18px] nb-border bg-[#FF5C5C]/25 p-4 text-sm font-bold text-[#D62828]">
                  {quoteMut.error?.message || 'Unable to compute quote right now. Check API connection.'}
                </div>
              )}

              {quoteMut.data && (
                <div className="mt-4 space-y-3">
                  <div className={`rounded-[18px] nb-border p-4 ${quoteMut.data.ok ? 'bg-[#2EE6A6]/35' : 'bg-[#FF5C5C]/25'}`}>
                    {quoteMut.data.ok ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold">Annual: {formatINR(quoteMut.data.annualPremium)}</div>
                          <div className="font-display text-2xl font-extrabold tabular-money break-words">
                            {formatINR(quoteMut.data.installmentPremium)} / instalment
                          </div>
                        </div>
                        <StatusChip status="IN_FORCE" label={`Age ${quoteMut.data.age}`} />
                      </div>
                    ) : (
                      <div className="text-sm font-bold text-[#D62828] break-words">{(quoteMut.data.errors || []).join('; ')}</div>
                    )}
                  </div>
                  {quoteMut.data.ok && (
                    <Breakdown
                      title="Show working (BR-01 to BR-04)"
                      steps={[
                        { label: `Base premium (₹${quoteMut.data.ratePer1000} / 1000)`, rule: 'BR-02', value: quoteMut.data.basePremium },
                        { label: `Term adjustment (factor ${quoteMut.data.termFactor})`, rule: 'BR-02', value: quoteMut.data.termAdjustment },
                        { label: 'High Sum Assured rebate', rule: 'BR-03', value: -quoteMut.data.rebate },
                        { label: 'Tobacco loading', rule: 'BR-04', value: quoteMut.data.tobaccoExtra },
                      ]}
                      totalLabel="Instalment payable"
                      totalAmount={quoteMut.data.installmentPremium}
                    />
                  )}
                </div>
              )}
            </Card>
          </motion.div>
        </section>

        {/* 2. How a policy lives */}
        <motion.section id="lifecycle" {...sectionMotion} className="space-y-6 scroll-mt-24">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">How a policy lives</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {MILESTONES.map((m) => {
              const Icon = m.icon;
              return (
                <Card key={m.title} className="flex flex-col justify-between">
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className={`inline-flex h-10 w-10 items-center justify-center rounded-[12px] nb-border ${m.tone}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-full nb-border bg-white px-2.5 py-0.5 text-xs font-extrabold">{m.rule}</span>
                    </div>
                    <h3 className="font-display text-lg font-extrabold">{m.title}</h3>
                    <p className="mt-1.5 text-sm text-black/80">{m.desc}</p>
                  </div>
                </Card>
              );
            })}
          </div>
        </motion.section>

        {/* 3. Grace, lapse and revival interactive slider */}
        <motion.section {...sectionMotion}>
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
                aria-label="Days past due date"
                className="w-full accent-black cursor-pointer"
              />
              <p className="text-sm font-medium">
                {daysPastDue === 0 && 'Paid on schedule — policy remains IN FORCE.'}
                {daysPastDue > 0 && daysPastDue <= 30 && 'Inside 30-day grace (15 days for monthly) — full cover continues.'}
                {daysPastDue > 30 && daysPastDue <= 730 && 'Past grace with < 3 years paid — policy lapses; revivable within 2 years with 9% p.a. simple interest.'}
                {daysPastDue > 730 && 'With 3+ years paid, policy converts to PAID-UP with reduced sum assured instead of lapsing.'}
              </p>
            </div>
          </Card>
        </motion.section>

        {/* 4. Plans */}
        <motion.section id="plans" {...sectionMotion} className="space-y-6 scroll-mt-24">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">Available Plans</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(plans.length
              ? plans
              : [
                  { id: 1, name: 'Secure Endowment', planType: 'ENDOWMENT', minEntryAge: 18, maxEntryAge: 55, minTerm: 5, maxTerm: 30, minSumAssured: 100000, maxSumAssured: 10000000, bonusRatePer1000: 45 },
                  { id: 2, name: 'Shield Term', planType: 'TERM', minEntryAge: 18, maxEntryAge: 55, minTerm: 5, maxTerm: 30, minSumAssured: 500000, maxSumAssured: 20000000, bonusRatePer1000: 0 },
                ]
            ).map((p) => (
              <Card
                key={p.id}
                title={p.name}
                subtitle={p.planType}
                tone={p.planType === 'ENDOWMENT' ? 'mint' : 'lilac'}
                action={
                  <a href="#quote-box" onClick={() => plans.length && setPlanId(String(p.id))}>
                    <Button size="sm" variant="secondary">Quote plan</Button>
                  </a>
                }
              >
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                  <div className="rounded-[12px] nb-border bg-white/80 px-3 py-2">
                    <dt className="text-xs font-semibold text-black/65">Entry Age</dt>
                    <dd className="font-extrabold">{p.minEntryAge}–{p.maxEntryAge} yrs</dd>
                  </div>
                  <div className="rounded-[12px] nb-border bg-white/80 px-3 py-2">
                    <dt className="text-xs font-semibold text-black/65">Policy Term</dt>
                    <dd className="font-extrabold">{p.minTerm}–{p.maxTerm} yrs</dd>
                  </div>
                  <div className="rounded-[12px] nb-border bg-white/80 px-3 py-2 sm:col-span-2">
                    <dt className="text-xs font-semibold text-black/65">Sum Assured Range</dt>
                    <dd className="font-extrabold tabular-money break-words">{formatINR(p.minSumAssured)} – {formatINR(p.maxSumAssured)}</dd>
                  </div>
                </dl>
              </Card>
            ))}
          </div>
        </motion.section>

        {/* 5. Your premium, explained */}
        <motion.section {...sectionMotion} className="space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">Your premium, explained (AC-1)</h2>
          <Breakdown
            title="Example: Age 30, ₹10,00,000 Endowment, 20 years, Monthly"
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
        </motion.section>

        {/* 6. Built for six roles */}
        <motion.section id="roles" {...sectionMotion} className="space-y-5 scroll-mt-24">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">Built for six roles</h2>
          <Tabs
            items={ROLE_TABS.map((r) => ({ key: r.key, label: r.label }))}
            activeKey={activeRole}
            onChange={setActiveRole}
          />
          <Card title={ROLE_TABS.find((r) => r.key === activeRole)?.label}>
            <p className="text-base font-medium">{ROLE_TABS.find((r) => r.key === activeRole)?.desc}</p>
          </Card>
        </motion.section>

        {/* 7. Web and mobile + security */}
        <motion.section id="security" {...sectionMotion} className="grid grid-cols-1 lg:grid-cols-2 gap-6 scroll-mt-24">
          <Card title="Web Portal & Mobile App" subtitle="Single Express 5 API contract across desktop & phone" tone="surface">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-[16px] nb-border bg-[#EEF3FF] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FF5C5C] border border-black" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FFC229] border border-black" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#2EE6A6] border border-black" />
                  </div>
                  <Monitor className="h-4 w-4 text-black/70" />
                </div>
                <div className="font-display text-sm font-extrabold">Next.js 16 Web Portal</div>
                <p className="text-xs text-black/75">All 6 roles · httpOnly session cookies · reports & CSV export.</p>
                <div className="flex flex-wrap gap-1">
                  {['Admin', 'UW', 'Cashier', 'Claims'].map((r) => (
                    <span key={r} className="rounded-full nb-border bg-white px-2 py-0.5 text-[11px] font-bold">{r}</span>
                  ))}
                </div>
              </div>

              <div className="rounded-[16px] nb-border bg-[#2EE6A6]/25 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full nb-border bg-[#FFC229] px-2 py-0.5 text-[10px] font-extrabold uppercase">Bearer API</span>
                  <Smartphone className="h-4 w-4 text-black/70" />
                </div>
                <div className="font-display text-sm font-extrabold">Flutter Companion App</div>
                <p className="text-xs text-black/75">Customer & Agent mobile workflows sharing live backend rules.</p>
                <div className="flex flex-wrap gap-1">
                  {['Policies', 'Dues', 'Loan', 'Quote'].map((t) => (
                    <span key={t} className="rounded-full nb-border bg-white px-2 py-0.5 text-[11px] font-bold">{t}</span>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <Card title="Bank-Grade Controls" subtitle="Server-side enforcement with immutable audit trails" tone="paper">
            <ul className="space-y-3 text-sm font-semibold">
              <li className="flex items-start gap-2.5 rounded-[14px] nb-border bg-white px-3.5 py-2.5">
                <Lock className="h-4 w-4 mt-0.5 shrink-0" />
                <span>5 wrong passwords lock account for 15 minutes; 30-min idle session timeout</span>
              </li>
              <li className="flex items-start gap-2.5 rounded-[14px] nb-border bg-white px-3.5 py-2.5">
                <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0" />
                <span>Server-side role & record scoping (404 on out-of-scope policy or claim IDs)</span>
              </li>
              <li className="flex items-start gap-2.5 rounded-[14px] nb-border bg-white px-3.5 py-2.5">
                <FileCheck2 className="h-4 w-4 mt-0.5 shrink-0" />
                <span>Full auditLogs history + transactional SELECT ... FOR UPDATE on money writes</span>
              </li>
            </ul>
          </Card>
        </motion.section>

        {/* 8. FAQ, CTA, Footer */}
        <motion.section id="faq" {...sectionMotion} className="space-y-6 scroll-mt-24">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">Frequently Asked Questions</h2>
          <Accordion
            items={[
              { title: 'Can I pay a partial instalment?', content: 'No. Under BR-07, payments must equal one or more exact whole instalments, allocated oldest due first.' },
              { title: 'What happens if a policy lapses after 3+ years?', content: 'Under BR-11, policies with 3 or more full years paid convert to PAID-UP with a proportionate sum assured instead of lapsing.' },
              { title: 'How do death claims handle open loans?', content: 'Loan principal plus simple interest accrued to the decision date is deducted before splitting the net payout across surviving nominees.' },
            ]}
          />

          <Card tone="cobalt" className="text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-display text-xl sm:text-2xl font-extrabold">Ready to explore the live portal?</h3>
                <p className="text-sm text-white/85">Sign in with any demo role or request access.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/register"><Button variant="accent">Request access</Button></Link>
                <Link href="/login"><Button variant="secondary">Sign in</Button></Link>
              </div>
            </div>
          </Card>
        </motion.section>
      </main>

      <footer className="border-t-3 border-black bg-white px-4 py-6 text-center text-sm font-semibold">
        LifeGuard Policy Lifecycle System · Built with Express 5, MySQL 8, Next.js 16 & Flutter
      </footer>
    </div>
  );
}
