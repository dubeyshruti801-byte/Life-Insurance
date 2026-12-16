'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { FileText, IndianRupee, AlertCircle, ShieldAlert, Skull, Landmark } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, Skeleton, StatCard, TextField } from '@/components/ui';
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

export default function AdminHomePage() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', month],
    queryFn: async () => {
      try {
        return await apiFetch(`/dashboard?month=${month}`, { skipAuthRedirect: true });
      } catch {
        return null;
      }
    },
    refetchInterval: 15000,
  });

  const { data: policiesData } = useQuery({
    queryKey: ['admin', 'policies-chart'],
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

  const financialData = data
    ? [
        { name: 'Collected', value: Number(data.premiumCollected || 0) },
        { name: 'Loans Out', value: Number(data.loanOutstanding || 0) },
      ]
    : [];

  const countData = data
    ? [
        { name: 'Issued', value: Number(data.policiesIssued || 0) },
        { name: 'Overdue', value: Number(data.installmentsOverdue || 0) },
        { name: 'Lapsed', value: Number(data.policiesLapsed || 0) },
        { name: 'Claims', value: Number(data.openClaims || 0) },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Admin Command Center</h1>
          <p className="text-sm text-black/70">Live portfolio metrics, user & plan management, and the business date time machine.</p>
        </div>
        <div className="w-44">
          <TextField label="Month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-44" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard label="Policies Issued" value={data?.policiesIssued ?? 0} icon={FileText} tone="mint" href="/reports" />
          <StatCard label="Premium Collected" value={data?.premiumCollected ?? 0} isMoney icon={IndianRupee} tone="cobalt" href="/reports" />
          <StatCard label="Instalments Overdue" value={data?.installmentsOverdue ?? 0} icon={AlertCircle} tone="marigold" href="/installments" />
          <StatCard label="Policies Lapsed" value={data?.policiesLapsed ?? 0} icon={ShieldAlert} tone="coral" href="/reports" />
          <StatCard label="Open Claims" value={data?.openClaims ?? 0} icon={Skull} tone="lilac" href="/claims" />
          <StatCard label="Loan Outstanding" value={data?.loanOutstanding ?? 0} isMoney icon={Landmark} href="/loans" />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <NbBarChartCard title="Financial Snapshot" data={financialData} isMoney color="#2B4EFF" />
        <NbBarChartCard title="Operational Counts" data={countData} color="#FFC229" />
        <NbDonutChartCard title="Policy Status Mix" data={policyStatusChart} />
      </div>

      <WorkflowDiagramCard
        steps={[
          { label: 'Plans & Rates', role: 'Admin', active: true },
          { label: 'Proposals', role: 'Agent / UW' },
          { label: 'First Receipt', role: 'Cashier' },
          { label: 'Issue Policy', role: 'UW' },
          { label: 'Time Machine & Jobs', role: 'Admin', active: true },
        ]}
      />

      <Card title="Quick Actions">
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/plans"><Button>Manage Plans</Button></Link>
          <Link href="/admin/users"><Button variant="secondary">Manage Users</Button></Link>
          <Link href="/admin/accessRequests"><Button variant="accent">Review Access Requests</Button></Link>
          <Link href="/admin/timeMachine"><Button variant="mint">Open Time Machine</Button></Link>
        </div>
      </Card>
    </div>
  );
}
