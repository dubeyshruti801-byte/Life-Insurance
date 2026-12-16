'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Shield, CalendarClock, Receipt } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { formatDate, formatINR } from '@/lib/format';
import { Button, Card, EmptyState, Skeleton, StatCard, StatusChip } from '@/components/ui';

export default function CustomerHomePage() {
  const { data: duesData, isLoading: loadingDues, isError: duesError, error: duesErrObj, refetch: refetchDues } = useQuery({
    queryKey: ['customer', 'dues'],
    queryFn: () => apiFetch('/installments?status=DUE&limit=20'),
  });

  const { data: policiesData, isLoading: loadingPolicies, isError: policiesError, error: policiesErrObj, refetch: refetchPolicies } = useQuery({
    queryKey: ['customer', 'policies'],
    queryFn: () => apiFetch('/policies?limit=20'),
  });

  const dues = duesData?.items || [];
  const policies = policiesData?.items || [];
  const nextDue = dues[0] || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">My Insurance</h1>
          <p className="text-sm text-black/70">Track your policies, upcoming premiums, revivals, loans, and maturity values.</p>
        </div>
        <Link href="/quote">
          <Button>Get a new quote</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          label="My Policies"
          value={policiesError ? '—' : policiesData?.total ?? policies.length}
          icon={Shield}
          tone="mint"
          href="/policies"
        />
        <StatCard
          label="Next Due Amount"
          value={nextDue ? nextDue.amount : 0}
          isMoney
          icon={CalendarClock}
          tone="marigold"
          hint={nextDue ? `${nextDue.policyNumber} due ${formatDate(nextDue.dueDate)}` : 'No dues'}
          href="/installments"
        />
        <StatCard label="Due Instalments" value={duesError ? '—' : duesData?.total ?? dues.length} icon={Receipt} tone="lilac" href="/installments" />
      </div>

      <Card title="My Policies" action={<Link href="/policies" className="text-sm font-bold text-[#2B4EFF] hover:underline">All policies</Link>}>
        {loadingPolicies ? (
          <Skeleton className="h-40" />
        ) : policiesError ? (
          <EmptyState
            title="Could not load policies"
            description={policiesErrObj?.message || 'Policy details are temporarily unavailable.'}
            action={<Button size="sm" variant="secondary" onClick={() => refetchPolicies()}>Retry</Button>}
          />
        ) : !policies.length ? (
          <EmptyState title="No policies yet" description="Contact your agent to start a new proposal." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {policies.map((p) => (
              <div key={p.id} className="rounded-[20px] nb-border nb-shadow-sm bg-white p-4 space-y-3 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-lg font-extrabold break-words">{p.policyNumber}</span>
                  <StatusChip status={p.status} />
                </div>
                <div className="text-sm text-black/75">
                  Sum Assured: <span className="font-bold text-black tabular-money">{formatINR(p.sumAssured)}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/policies/${p.id}/overview`}>
                    <Button size="sm" variant="secondary">Overview</Button>
                  </Link>
                  {p.status === 'LAPSED' && (
                    <Link href={`/policies/${p.id}/revival`}>
                      <Button size="sm" variant="accent">Revive</Button>
                    </Link>
                  )}
                  <Link href={`/policies/${p.id}/maturity`}>
                    <Button size="sm" variant="secondary">Maturity</Button>
                  </Link>
                  <Link href={`/policies/${p.id}/loan`}>
                    <Button size="sm" variant="secondary">Loan</Button>
                  </Link>
                  <Link href={`/policies/${p.id}/surrender`}>
                    <Button size="sm" variant="secondary">Surrender</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Upcoming Dues" action={<Link href="/installments" className="text-sm font-bold text-[#2B4EFF] hover:underline">View due list</Link>}>
        {loadingDues ? (
          <Skeleton className="h-32" />
        ) : duesError ? (
          <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">{duesErrObj?.message || 'Could not load due instalments.'}</span>
            <Button size="sm" variant="secondary" onClick={() => refetchDues()}>Retry</Button>
          </div>
        ) : !dues.length ? (
          <EmptyState title="All caught up" description="You have no due instalments." />
        ) : (
          <div className="space-y-2.5">
            {dues.slice(0, 5).map((d) => (
              <Link key={d.id} href={`/policies/${d.policyId}/schedule`} className="block rounded-[16px] nb-border bg-white p-3.5 hover:bg-[#EEF3FF] transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                  <div className="min-w-0">
                    <div className="font-bold break-words">{d.policyNumber} · Instalment #{d.installmentNumber}</div>
                    <div className="text-xs text-black/65">Due {formatDate(d.dueDate)}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                    <StatusChip status={d.lapseRisk} />
                    <span className="font-bold tabular-money">{formatINR(d.amount)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
