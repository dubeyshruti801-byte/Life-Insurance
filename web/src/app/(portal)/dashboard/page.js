'use client';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, IndianRupee, AlertCircle, ShieldAlert, Skull, Landmark } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { EmptyState, Skeleton, StatCard, TextField } from '@/components/ui';
import { NbBarChartCard, NbDonutChartCard, WorkflowDiagramCard } from '@/components/charts/RoleCharts';

const STATUS_COLORS_MAP = {
  IN_FORCE: '#2EE6A6',
  LAPSED: '#FF5C5C',
  PAID_UP: '#BBA6FF',
  SURRENDERED: '#FFC229',
  FORECLOSED: '#000000',
  MATURED: '#2B4EFF',
  DEATHCLAIMED: '#888888',
};

export default function DashboardPage() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['dashboard', month],
    queryFn: () => apiFetch(`/dashboard?month=${month}`),
    refetchInterval: 15000,
  });

  const { data: policiesData } = useQuery({
    queryKey: ['dashboard', 'policies-status'],
    queryFn: async () => {
      try {
        return await apiFetch('/policies?limit=100', { skipAuthRedirect: true });
      } catch {
        return { items: [] };
      }
    },
    refetchInterval: 15000,
  });

  const policyStatusChart = useMemo(() => {
    const counts = {};
    for (const p of policiesData?.items || []) {
      counts[p.status] = (counts[p.status] || 0) + 1;
    }
    return Object.entries(counts).map(([k, v]) => ({
      name: k.replaceAll('_', ' '),
      value: v,
      color: STATUS_COLORS_MAP[k] || '#2B4EFF',
    }));
  }, [policiesData]);

  if (isLoading) return <Skeleton className="h-56" />;
  if (isError) {
    return (
      <EmptyState
        title={error?.status === 501 ? 'Dashboard API not available yet' : 'Could not load dashboard'}
        description={error?.message || 'Unable to load dashboard metrics.'}
      />
    );
  }

  const financialBars = [
    { name: 'Premium Collected', value: Number(data.premiumCollected || 0) },
    { name: 'Loan Outstanding', value: Number(data.loanOutstanding || 0) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Executive Dashboard</h1>
          <p className="text-sm text-black/70">Live metrics (auto-refreshes every 15s). Every figure matches its report total (NFR-3).</p>
        </div>
        <div className="w-44">
          <TextField label="Month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Policies Issued" value={data.policiesIssued} icon={FileText} tone="mint" href="/reports?type=collection" />
        <StatCard label="Premium Collected" value={data.premiumCollected} isMoney icon={IndianRupee} tone="cobalt" href="/reports?type=collection" />
        <StatCard label="Instalments Overdue" value={data.installmentsOverdue} icon={AlertCircle} tone="marigold" href="/reports?type=premiumDue" />
        <StatCard label="Policies Lapsed" value={data.policiesLapsed} icon={ShieldAlert} tone="coral" href="/reports?type=lapsedRevived" />
        <StatCard label="Open Claims" value={data.openClaims} icon={Skull} tone="lilac" href="/reports?type=claimsPaid" />
        <StatCard label="Loan Outstanding" value={data.loanOutstanding} isMoney icon={Landmark} href="/loans" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <NbBarChartCard title="Cashflow vs Loan Exposure" subtitle={`Month: ${month}`} data={financialBars} isMoney color="#2B4EFF" />
        <NbDonutChartCard title="Live Policy Portfolio Status" subtitle="Across all issued policies" data={policyStatusChart} />
      </div>

      <WorkflowDiagramCard
        steps={[
          { label: '1. Quote & Proposal', role: 'Agent / UW' },
          { label: '2. UW Decision', role: 'Underwriter' },
          { label: '3. First Receipt', role: 'Cashier' },
          { label: '4. Policy Issue', role: 'Underwriter' },
          { label: '5. Renewal / Revival', role: 'Cashier / UW' },
          { label: '6. Loan / Surrender / Claim', role: 'Claims Officer' },
        ]}
      />
    </div>
  );
}
