'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, IndianRupee, AlertCircle, ShieldAlert, Skull, Landmark } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, EmptyState, Skeleton, StatCard, TextField } from '@/components/ui';

export default function DashboardPage() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard', month],
    queryFn: () => apiFetch(`/dashboard?month=${month}`),
  });

  if (isLoading) return <Skeleton className="h-56" />;
  if (isError || !data) {
    return (
      <EmptyState
        title={error?.status === 501 ? 'Dashboard unavailable' : 'Could not load dashboard'}
        description={error?.message || 'Unable to load dashboard metrics.'}
        action={
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Executive Dashboard</h1>
          <p className="text-sm text-black/70">NFR-3: Every figure matches its corresponding report total.</p>
        </div>
        <div className="w-full sm:w-44">
          <TextField label="Month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Policies Issued" value={data.policiesIssued} icon={FileText} tone="mint" href="/reports?type=collection" />
        <StatCard label="Premium Collected" value={data.premiumCollected} isMoney icon={IndianRupee} tone="cobalt" href="/reports?type=collection" />
        <StatCard label="Instalments Overdue" value={data.installmentsOverdue} icon={AlertCircle} tone="marigold" href="/reports?type=premiumDue" />
        <StatCard label="Policies Lapsed" value={data.policiesLapsed} icon={ShieldAlert} tone="coral" href="/reports?type=lapsedRevived" />
        <StatCard label="Open Claims" value={data.openClaims} icon={Skull} tone="lilac" href="/reports?type=claimsPaid" />
        <StatCard label="Loan Outstanding" value={data.loanOutstanding} isMoney icon={Landmark} href="/reports?type=loanLedger" />
      </div>

      <Card title="Audit & Consistency Guarantee" tone="paper">
        <p className="text-sm text-black/80">
          Click any card above to open the underlying report with matching row-level totals and CSV export.
        </p>
      </Card>
    </div>
  );
}
