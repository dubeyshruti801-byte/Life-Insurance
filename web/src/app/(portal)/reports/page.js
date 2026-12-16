'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../layout';
import { Button, Card, DataTable, DateField, EmptyState, Select, Skeleton, Tabs, useToast } from '@/components/ui';

const REPORT_TYPES = [
  { key: 'premiumDue', label: 'Premium Due' },
  { key: 'collection', label: 'Collection' },
  { key: 'lapsedRevived', label: 'Lapsed & Revived' },
  { key: 'loanLedger', label: 'Loan Ledger' },
  { key: 'claimsPaid', label: 'Claims Paid' },
];

function ReportsInner() {
  const params = useSearchParams();
  const { user } = usePortalUser();
  const { push } = useToast();
  const paramType = params.get('type');
  const validParamType = REPORT_TYPES.some((r) => r.key === paramType) ? paramType : 'premiumDue';
  const [type, setType] = useState(validParamType);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [planId, setPlanId] = useState('');
  const [agentId, setAgentId] = useState('');

  useEffect(() => {
    if (paramType && REPORT_TYPES.some((r) => r.key === paramType)) {
      setType(paramType);
    }
  }, [paramType]);

  const qs = new URLSearchParams();
  if (from) qs.set('from', from);
  if (to) qs.set('to', to);
  if (planId) qs.set('planId', planId);
  if (agentId) qs.set('agentId', agentId);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['reports', type, qs.toString()],
    queryFn: () => apiFetch(`/reports/${type}?${qs.toString()}`),
  });

  const { data: plansData } = useQuery({
    queryKey: ['plans', 'filter'],
    queryFn: () => apiFetch('/plans'),
  });

  const isStaff = ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER'].includes(user?.role);
  const { data: agentsData } = useQuery({
    queryKey: ['users', 'agents'],
    enabled: isStaff,
    queryFn: () => apiFetch('/users/agents'),
  });

  const exportCsv = async () => {
    try {
      const res = await fetch(`/api/v1/reports/${type}/export?${qs.toString()}`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`Export failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-report.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      push(`${type}-report.csv downloaded.`, 'mint');
    } catch (err) {
      push(err?.message || 'Could not export CSV.', 'coral');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Reports & Exports</h1>
        <p className="text-sm text-black/70">Filterable operational reports with totals row and formula-safe CSV export.</p>
      </div>

      <Tabs items={REPORT_TYPES} activeKey={type} onChange={setType} />

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
          <DateField label="From" value={from} onChange={(e) => setFrom(e.target.value)} />
          <DateField label="To" value={to} onChange={(e) => setTo(e.target.value)} />
          <Select
            label="Plan"
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
            options={[
              { value: '', label: 'All plans' },
              ...((plansData?.items || []).map((p) => ({ value: String(p.id), label: p.name }))),
            ]}
          />
          {isStaff && (
            <Select
              label="Agent"
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
              options={[
                { value: '', label: 'All agents' },
                ...((agentsData?.items || []).map((a) => ({ value: String(a.id), label: a.fullName }))),
              ]}
            />
          )}
        </div>

        {isLoading ? (
          <Skeleton className="h-56" />
        ) : isError ? (
          <EmptyState
            title={error?.status === 501 ? 'Report unavailable' : 'Could not load report'}
            description={error?.message || 'Unable to load report.'}
            action={error?.status !== 501 ? <Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button> : undefined}
          />
        ) : (
          <div className="space-y-4">
            {data?.totals && (
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className="rounded-full nb-border bg-[#EEF3FF] px-3 py-1">
                  Records: {data.totals.count ?? (data.rows || []).length}
                </span>
                {typeof data.totals.lapsedCount === 'number' && (
                  <span className="rounded-full nb-border bg-[#FF5C5C]/25 px-3 py-1">
                    Lapsed: {data.totals.lapsedCount}
                  </span>
                )}
                {typeof data.totals.revivedCount === 'number' && (
                  <span className="rounded-full nb-border bg-[#2EE6A6]/35 px-3 py-1">
                    Revived: {data.totals.revivedCount}
                  </span>
                )}
              </div>
            )}
            <DataTable
              columns={data.columns || []}
              rows={data.rows || []}
              totals={data.totals || null}
              onExport={exportCsv}
            />
          </div>
        )}
      </Card>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64" />}>
      <ReportsInner />
    </Suspense>
  );
}
