'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Users, FileText, CalendarClock, IndianRupee, ShieldAlert, Landmark } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { formatDate, formatINR } from '@/lib/format';
import { Button, Card, EmptyState, Skeleton, StatCard, StatusChip } from '@/components/ui';

export default function AgentHomePage() {
  const { data: summaryData, isLoading: loadingSummary, isError: summaryError, error: summaryErrObj, refetch: refetchSummary } = useQuery({
    queryKey: ['agent', 'summary'],
    queryFn: () => apiFetch('/dashboard/summary'),
  });

  const { data: proposersData } = useQuery({
    queryKey: ['agent', 'proposers'],
    queryFn: () => apiFetch('/proposers?limit=1'),
  });

  const { data: proposalsData } = useQuery({
    queryKey: ['agent', 'proposals'],
    queryFn: () => apiFetch('/proposals?limit=1'),
  });

  const { data: duesData, isLoading: loadingDues, isError: duesError, error: duesErrObj, refetch: refetchDues } = useQuery({
    queryKey: ['agent', 'dues'],
    queryFn: () => apiFetch('/installments?status=DUE&limit=20'),
  });

  const dues = duesData?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Agent Workspace</h1>
          <p className="text-sm text-black/70">Manage your customers, submit proposals, and follow up on due instalments.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/quote"><Button variant="secondary">Quick Quote</Button></Link>
          <Link href="/proposals/new"><Button>New Proposal</Button></Link>
        </div>
      </div>

      {loadingSummary ? (
        <Skeleton className="h-44" />
      ) : summaryError ? (
        <EmptyState
          title="Could not load workspace metrics"
          description={summaryErrObj?.message || 'Unable to load agent summary.'}
          action={
            <Button size="sm" variant="secondary" onClick={() => refetchSummary()}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard label="My Customers" value={proposersData?.total ?? 0} icon={Users} tone="lilac" href="/policies" />
          <StatCard label="My Proposals" value={proposalsData?.total ?? 0} icon={FileText} tone="marigold" href="/proposals" />
          <StatCard label="Premium Collected" value={summaryData?.premiumCollected ?? 0} isMoney icon={IndianRupee} tone="mint" href="/receipts" />
          <StatCard label="Dues to Follow Up" value={duesData?.total ?? summaryData?.installmentsOverdue ?? 0} icon={CalendarClock} tone="coral" href="/installments" />
          <StatCard label="Policies Lapsed" value={summaryData?.policiesLapsed ?? 0} icon={ShieldAlert} tone="paper" href="/reports?type=lapsedRevived" />
          <StatCard label="Loan Outstanding" value={summaryData?.loanOutstanding ?? 0} isMoney icon={Landmark} tone="cobalt" href="/policies" />
        </div>
      )}

      <Card title="Upcoming Customer Dues" action={<Link href="/installments" className="text-sm font-bold text-[#2B4EFF] hover:underline">Due list</Link>}>
        {loadingDues ? (
          <Skeleton className="h-36" />
        ) : duesError ? (
          <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">{duesErrObj?.message || 'Could not load customer dues.'}</span>
            <Button size="sm" variant="secondary" onClick={() => refetchDues()}>Retry</Button>
          </div>
        ) : !dues.length ? (
          <p className="text-sm text-black/70">No due instalments for your customers.</p>
        ) : (
          <div className="space-y-2.5">
            {dues.slice(0, 5).map((d) => (
              <Link key={d.id} href={`/policies/${d.policyId}/overview`} className="block rounded-[16px] nb-border bg-white p-3.5 hover:bg-[#EEF3FF] transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold break-words">{d.policyNumber} · {d.proposerName}</div>
                    <div className="text-xs text-black/65">Due {formatDate(d.dueDate)} · {d.proposerMobile}</div>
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
