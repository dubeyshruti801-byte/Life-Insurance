'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Shield, CalendarClock, Receipt } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { formatDate, formatINR } from '@/lib/format';
import { Button, Card, EmptyState, Skeleton, StatCard, StatusChip } from '@/components/ui';
import { NbBarChartCard, NbDonutChartCard } from '@/components/charts/RoleCharts';

export default function CustomerHomePage() {
  const { data: duesData, isLoading: loadingDues } = useQuery({
    queryKey: ['customer', 'dues'],
    queryFn: () => apiFetch('/installments?status=DUE&limit=20'),
    refetchInterval: 15000,
  });

  const { data: policiesData, isLoading: loadingPolicies } = useQuery({
    queryKey: ['customer', 'policies'],
    queryFn: () => apiFetch('/policies?limit=20'),
    refetchInterval: 15000,
  });

  const dues = duesData?.items || [];
  const policies = policiesData?.items || [];
  const nextDue = dues[0] || null;
  const totalCover = policies.reduce((acc, p) => acc + Number(p.sumAssured || 0), 0);

  const policyStatusChart = useMemo(() => {
    const colors = { IN_FORCE: '#2EE6A6', LAPSED: '#FF5C5C', PAID_UP: '#BBA6FF', MATURED: '#2B4EFF' };
    const counts = {};
    for (const p of policies) counts[p.status] = (counts[p.status] || 0) + 1;
    return Object.entries(counts).map(([k, value]) => ({
      name: k.replaceAll('_', ' '),
      value,
      color: colors[k] || '#FFC229',
    }));
  }, [policies]);

  const coverByPolicyBars = useMemo(
    () => policies.map((p) => ({ name: p.policyNumber, value: Number(p.sumAssured || 0) })),
    [policies]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">My Insurance</h1>
          <p className="text-sm text-black/70">Track your policies, upcoming premiums, revivals, loans, and maturity values.</p>
        </div>
        <Link href="/quote"><Button>Get a new quote</Button></Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Sum Assured" value={totalCover} isMoney icon={Shield} tone="mint" href="/policies" />
        <StatCard
          label="Next Due Amount"
          value={nextDue ? nextDue.amount : 0}
          isMoney
          icon={CalendarClock}
          tone="marigold"
          hint={nextDue ? `${nextDue.policyNumber} due ${formatDate(nextDue.dueDate)}` : 'No dues'}
          href="/installments"
        />
        <StatCard label="Due Instalments" value={dues.length} icon={Receipt} tone="lilac" href="/installments" />
      </div>

      {policies.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <NbBarChartCard title="Sum Assured by Policy" data={coverByPolicyBars} isMoney color="#2B4EFF" />
          <NbDonutChartCard title="My Policy Status" data={policyStatusChart} />
        </div>
      )}

      <Card title="My Policies" action={<Link href="/policies" className="text-sm font-bold text-[#2B4EFF] hover:underline">All policies</Link>}>
        {loadingPolicies ? (
          <Skeleton className="h-40" />
        ) : !policies.length ? (
          <EmptyState title="No policies yet" description="Contact your agent to start a new proposal." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {policies.map((p) => (
              <div key={p.id} className="rounded-[20px] nb-border nb-shadow-sm bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-extrabold">{p.policyNumber}</span>
                  <StatusChip status={p.status} />
                </div>
                <div className="text-sm text-black/75">
                  {p.planName} · Sum Assured: <span className="font-bold text-black tabular-money">{formatINR(p.sumAssured)}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/policies/${p.id}/overview`}><Button size="sm" variant="secondary">Overview</Button></Link>
                  <Link href={`/policies/${p.id}/schedule`}><Button size="sm" variant="secondary">Schedule</Button></Link>
                  <Link href={`/policies/${p.id}/maturity`}><Button size="sm" variant="secondary">Maturity</Button></Link>
                  {p.status === 'LAPSED' && (
                    <Link href={`/policies/${p.id}/revival`}><Button size="sm" variant="accent">Revive</Button></Link>
                  )}
                  <Link href={`/policies/${p.id}/loan`}><Button size="sm" variant="secondary">Loan</Button></Link>
                  <Link href={`/policies/${p.id}/surrender`}><Button size="sm" variant="secondary">Surrender</Button></Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Upcoming Dues" action={<Link href="/installments" className="text-sm font-bold text-[#2B4EFF] hover:underline">View due list</Link>}>
        {loadingDues ? (
          <Skeleton className="h-32" />
        ) : !dues.length ? (
          <EmptyState title="All caught up" description="You have no due instalments." />
        ) : (
          <div className="space-y-2.5">
            {dues.slice(0, 5).map((d) => (
              <div key={d.id} className="rounded-[16px] nb-border bg-white p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold">{d.policyNumber} · Instalment #{d.installmentNumber}</div>
                  <div className="text-xs text-black/65">Due {formatDate(d.dueDate)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusChip status={d.lapseRisk} />
                  <span className="font-bold tabular-money">{formatINR(d.amount)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
