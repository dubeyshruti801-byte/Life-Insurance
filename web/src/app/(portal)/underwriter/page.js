'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { FileText, Clock, CheckCircle2, RefreshCw } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { formatINR } from '@/lib/format';
import { Button, Card, EmptyState, Skeleton, StatCard, StatusChip } from '@/components/ui';
import { NbBarChartCard, NbDonutChartCard, WorkflowDiagramCard } from '@/components/charts/RoleCharts';

export default function UnderwriterHomePage() {
  const { data: propsData, isLoading } = useQuery({
    queryKey: ['uw', 'proposals'],
    queryFn: () => apiFetch('/proposals?limit=100'),
    refetchInterval: 15000,
  });

  const { data: revivalsData } = useQuery({
    queryKey: ['uw', 'revivals'],
    queryFn: () => apiFetch('/revivals?limit=50'),
    refetchInterval: 15000,
  });

  const proposals = propsData?.items || [];
  const pending = proposals.filter((p) => p.status === 'PENDING');
  const awaitingReceipt = proposals.filter((p) => p.status === 'APPROVED' && !p.firstReceiptId);
  const readyToIssue = proposals.filter((p) => p.status === 'APPROVED' && p.firstReceiptId);
  const issued = proposals.filter((p) => p.status === 'ISSUED');
  const declined = proposals.filter((p) => p.status === 'DECLINED');

  const revivals = revivalsData?.items || [];
  const pendingRevivals = revivals.filter((r) => r.status === 'PENDING');

  const proposalDonut = useMemo(
    () => [
      { name: 'Pending UW', value: pending.length, color: '#FFC229' },
      { name: 'Awaiting Receipt', value: awaitingReceipt.length, color: '#BBA6FF' },
      { name: 'Ready to Issue', value: readyToIssue.length, color: '#2EE6A6' },
      { name: 'Issued', value: issued.length, color: '#2B4EFF' },
      { name: 'Declined', value: declined.length, color: '#FF5C5C' },
    ],
    [pending.length, awaitingReceipt.length, readyToIssue.length, issued.length, declined.length]
  );

  const revivalBars = useMemo(() => {
    const counts = { PENDING: 0, APPROVED: 0, COMPLETED: 0, DECLINED: 0 };
    for (const r of revivals) counts[r.status] = (counts[r.status] || 0) + 1;
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [revivals]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Underwriter Workbench</h1>
          <p className="text-sm text-black/70">Approve proposals, issue paid policies, and decide revival requests.</p>
        </div>
        <Link href="/proposals/new"><Button>New proposal</Button></Link>
      </div>

      {isLoading ? (
        <Skeleton className="h-36" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Pending Proposals" value={pending.length} icon={FileText} tone="marigold" href="/proposals?status=PENDING" />
          <StatCard label="Awaiting First Receipt" value={awaitingReceipt.length} icon={Clock} tone="lilac" href="/proposals?status=APPROVED" />
          <StatCard label="Ready to Issue" value={readyToIssue.length} icon={CheckCircle2} tone="mint" href="/proposals?status=APPROVED" />
          <StatCard label="Pending Revivals" value={pendingRevivals.length} icon={RefreshCw} tone="coral" href="/revivals" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <NbDonutChartCard title="Proposal Pipeline" subtitle="Live breakdown by stage" data={proposalDonut} />
        <NbBarChartCard title="Revival Requests" subtitle="By decision status" data={revivalBars} color="#BBA6FF" />
      </div>

      <WorkflowDiagramCard
        title="Underwriting & Issuance Flow"
        steps={[
          { label: `1. Pending Review (${pending.length})`, role: 'Underwriter', active: true },
          { label: `2. First Receipt (${awaitingReceipt.length})`, role: 'Cashier' },
          { label: `3. Ready to Issue (${readyToIssue.length})`, role: 'Underwriter', active: true },
          { label: `4. Policy Active (${issued.length})`, role: 'In Force' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Pending Proposals to Review" action={<Link href="/proposals" className="text-sm font-bold text-[#2B4EFF] hover:underline">All proposals</Link>}>
          {!pending.length ? (
            <EmptyState title="No pending proposals" description="New proposals submitted by agents will appear here." />
          ) : (
            <div className="space-y-3">
              {pending.slice(0, 5).map((p) => (
                <Link key={p.id} href={`/proposals/${p.id}`} className="block rounded-[16px] nb-border bg-white p-3.5 hover:bg-[#EEF3FF]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold">{p.proposalNumber} · {p.proposerName}</div>
                      <div className="text-xs text-black/65">{p.planName} · {formatINR(p.sumAssured)}</div>
                    </div>
                    <Button size="sm" variant="accent">Review</Button>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card title="Ready to Issue Policies" action={<Link href="/proposals" className="text-sm font-bold text-[#2B4EFF] hover:underline">All proposals</Link>}>
          {!readyToIssue.length ? (
            <EmptyState title="None ready to issue" description="Once Cashier records first receipt, proposals move here." />
          ) : (
            <div className="space-y-3">
              {readyToIssue.slice(0, 5).map((p) => (
                <Link key={p.id} href={`/proposals/${p.id}`} className="block rounded-[16px] nb-border bg-white p-3.5 hover:bg-[#EEF3FF]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold">{p.proposalNumber} · {p.proposerName}</div>
                      <div className="text-xs text-black/65">Receipt {p.firstReceiptNumber} paid</div>
                    </div>
                    <StatusChip status="APPROVED" label="Issue Now" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
