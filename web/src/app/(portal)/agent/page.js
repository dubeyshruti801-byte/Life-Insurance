'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Users, FileText, CalendarClock, Calculator } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { formatDate, formatINR } from '@/lib/format';
import { Button, Card, Skeleton, StatCard, StatusChip } from '@/components/ui';
import { NbBarChartCard, NbDonutChartCard, WorkflowDiagramCard } from '@/components/charts/RoleCharts';

export default function AgentHomePage() {
  const { data: proposersData } = useQuery({
    queryKey: ['agent', 'proposers'],
    queryFn: () => apiFetch('/proposers?limit=100'),
    refetchInterval: 15000,
  });

  const { data: proposalsData, isLoading } = useQuery({
    queryKey: ['agent', 'proposals'],
    queryFn: () => apiFetch('/proposals?limit=100'),
    refetchInterval: 15000,
  });

  const { data: duesData } = useQuery({
    queryKey: ['agent', 'dues'],
    queryFn: () => apiFetch('/installments?status=DUE&limit=50'),
    refetchInterval: 15000,
  });

  const { data: summaryData } = useQuery({
    queryKey: ['agent', 'summary'],
    queryFn: async () => {
      try {
        return await apiFetch('/dashboard/summary', { skipAuthRedirect: true });
      } catch {
        return null;
      }
    },
    refetchInterval: 15000,
  });

  const proposers = proposersData?.items || [];
  const proposals = proposalsData?.items || [];
  const dues = duesData?.items || [];

  const proposalDonut = useMemo(() => {
    const colors = { PENDING: '#FFC229', APPROVED: '#BBA6FF', ISSUED: '#2EE6A6', DECLINED: '#FF5C5C' };
    const counts = {};
    for (const p of proposals) counts[p.status] = (counts[p.status] || 0) + 1;
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      color: colors[name] || '#2B4EFF',
    }));
  }, [proposals]);

  const duesRiskBars = useMemo(() => {
    const counts = { NONE: 0, IN_GRACE: 0, PAST_GRACE: 0 };
    for (const d of dues) counts[d.lapseRisk] = (counts[d.lapseRisk] || 0) + 1;
    return Object.entries(counts).map(([k, value]) => ({ name: k.replaceAll('_', ' '), value }));
  }, [dues]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Agent Workspace</h1>
          <p className="text-sm text-black/70">
            Onboard proposers, submit proposals, follow up on dues{summaryData ? ` · Collected this month: ${formatINR(summaryData.premiumCollected)}` : ''}.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/quote"><Button variant="secondary">Quick Quote</Button></Link>
          <Link href="/proposals/new"><Button>New Proposal</Button></Link>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-36" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="My Customers" value={proposers.length} icon={Users} tone="lilac" href="/policies" />
          <StatCard label="My Proposals" value={proposals.length} icon={FileText} tone="marigold" href="/proposals" />
          <StatCard label="Dues to Follow Up" value={dues.length} icon={CalendarClock} tone="coral" href="/installments" />
          <StatCard label="Quick Quote" value="BR-01–04" icon={Calculator} tone="mint" href="/quote" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <NbDonutChartCard title="My Proposals by Status" data={proposalDonut} />
        <NbBarChartCard title="Customer Dues by Lapse Risk" data={duesRiskBars} color="#FF5C5C" />
      </div>

      <WorkflowDiagramCard
        title="Agent Servicing Flow"
        steps={[
          { label: 'Quote & Proposal', role: 'Agent', active: true },
          { label: 'UW Approval → Cashier Receipt → Issue', role: 'Backoffice' },
          { label: 'Follow Up Dues / Collect Renewal', role: 'Agent', active: true },
          { label: 'Revival / Death Claim Intake', role: 'Agent', active: true },
        ]}
      />

      <Card title="Upcoming Customer Dues" action={<Link href="/installments" className="text-sm font-bold text-[#2B4EFF] hover:underline">Due list</Link>}>
        {!dues.length ? (
          <p className="text-sm text-black/70">No due instalments for your customers.</p>
        ) : (
          <div className="space-y-2.5">
            {dues.slice(0, 5).map((d) => (
              <div key={d.id} className="rounded-[16px] nb-border bg-white p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold">{d.policyNumber} · {d.proposerName}</div>
                  <div className="text-xs text-black/65">Due {formatDate(d.dueDate)} · {d.proposerMobile}</div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusChip status={d.lapseRisk} />
                  <span className="font-bold tabular-money">{formatINR(d.amount)}</span>
                  {d.policyStatus === 'IN_FORCE' && (
                    <Link href={`/receipts/new?policyId=${d.policyId}`}>
                      <Button size="sm">Collect</Button>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
