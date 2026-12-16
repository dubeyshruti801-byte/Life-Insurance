'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Skull, AlertTriangle, FileWarning, Landmark } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { formatDate, formatINR } from '@/lib/format';
import { Button, Card, EmptyState, Skeleton, StatCard, StatusChip } from '@/components/ui';
import { NbBarChartCard, NbDonutChartCard, WorkflowDiagramCard } from '@/components/charts/RoleCharts';

export default function ClaimsOfficerHomePage() {
  const { data: claimsData, isLoading: loadingClaims } = useQuery({
    queryKey: ['claimsOfficer', 'claims'],
    queryFn: () => apiFetch('/claims?limit=50'),
    refetchInterval: 15000,
  });

  const { data: surrendersData } = useQuery({
    queryKey: ['claimsOfficer', 'surrenders'],
    queryFn: () => apiFetch('/surrenders?limit=50'),
    refetchInterval: 15000,
  });

  const { data: loansData } = useQuery({
    queryKey: ['claimsOfficer', 'loans'],
    queryFn: () => apiFetch('/loans?limit=50'),
    refetchInterval: 15000,
  });

  const allClaims = claimsData?.items || [];
  const pendingClaims = allClaims.filter((c) => c.status === 'REGISTERED');
  const earlyCount = pendingClaims.filter((c) => c.isEarlyClaim).length;

  const allSurrenders = surrendersData?.items || [];
  const pendingSurrenders = allSurrenders.filter((s) => s.status === 'PENDING');

  const allLoans = loansData?.items || [];
  const pendingLoans = allLoans.filter((l) => l.status === 'REQUESTED');

  const servicingDonut = useMemo(
    () => [
      { name: 'Pending Claims', value: pendingClaims.length, color: '#FF5C5C' },
      { name: 'Pending Surrenders', value: pendingSurrenders.length, color: '#BBA6FF' },
      { name: 'Pending Loans', value: pendingLoans.length, color: '#FFC229' },
      { name: 'Approved Claims', value: allClaims.filter((c) => c.status === 'APPROVED').length, color: '#2EE6A6' },
    ],
    [pendingClaims.length, pendingSurrenders.length, pendingLoans.length, allClaims]
  );

  const loanExposureBars = useMemo(() => {
    const activeLoans = allLoans.filter((l) => l.status === 'APPROVED');
    return [
      { name: 'Principal Out', value: activeLoans.reduce((a, l) => a + Number(l.principalOutstanding || 0), 0) },
      { name: 'Interest Out', value: activeLoans.reduce((a, l) => a + Number(l.interestOutstanding || 0), 0) },
    ];
  }, [allLoans]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Claims & Benefits Desk</h1>
          <p className="text-sm text-black/70">Investigate death claims, approve surrenders, and sanction policy loans.</p>
        </div>
        <Link href="/claims/new"><Button>Register death claim</Button></Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Pending Death Claims" value={pendingClaims.length} icon={Skull} tone="coral" href="/claims" />
        <StatCard label="Early-Claim Flags" value={earlyCount} icon={AlertTriangle} tone="marigold" href="/claims" />
        <StatCard label="Pending Surrenders" value={pendingSurrenders.length} icon={FileWarning} tone="lilac" href="/surrenders" />
        <StatCard label="Pending Loans" value={pendingLoans.length} icon={Landmark} tone="mint" href="/loans" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <NbDonutChartCard title="Claims & Servicing Queue" subtitle="Live workload distribution" data={servicingDonut} />
        <NbBarChartCard title="Active Loan Portfolio" subtitle="Principal vs Interest" data={loanExposureBars} isMoney color="#2B4EFF" />
      </div>

      <WorkflowDiagramCard
        title="Claims & Exit Payout Flow"
        steps={[
          { label: 'Claim / Surrender / Loan Requested', role: 'Agent / Customer' },
          { label: 'Early Check & Deceased Nominees', role: 'Claims Officer', active: true },
          { label: 'Loan Offset (Accrued Interest)', role: 'System' },
          { label: 'Payout Split & Policy Closed', role: 'Claims Officer', active: true },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Registered Claims Awaiting Decision" action={<Link href="/claims" className="text-sm font-bold text-[#2B4EFF] hover:underline">View all</Link>}>
          {loadingClaims ? (
            <Skeleton className="h-40" />
          ) : !pendingClaims.length ? (
            <EmptyState title="No pending claims" description="All registered death claims have been decided." />
          ) : (
            <div className="space-y-3">
              {pendingClaims.slice(0, 5).map((c) => (
                <Link key={c.id} href={`/claims/${c.id}`} className="block rounded-[16px] nb-border bg-white p-3.5 hover:bg-[#EEF3FF]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold">{c.claimNumber} · {c.policyNumber} ({c.proposerName})</div>
                    <div className="flex items-center gap-2">
                      {c.isEarlyClaim && <StatusChip status="PENDING" label="Early Claim" />}
                      <StatusChip status={c.status} />
                    </div>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-black/70">
                    <span>Died {formatDate(c.dateOfDeath)} · {c.stateAtDeath}</span>
                    <span className="font-bold text-black tabular-money">Net {formatINR(c.netPayable)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card title="Pending Loans & Surrenders" action={<Link href="/loans" className="text-sm font-bold text-[#2B4EFF] hover:underline">Open queues</Link>}>
          {!pendingLoans.length && !pendingSurrenders.length ? (
            <EmptyState title="No pending loans or surrenders" description="New customer loan and surrender requests will appear here." />
          ) : (
            <div className="space-y-3">
              {pendingLoans.slice(0, 3).map((l) => (
                <Link key={`l-${l.id}`} href="/loans" className="block rounded-[16px] nb-border bg-white p-3.5 hover:bg-[#EEF3FF]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">Loan · {l.policyNumber || `Policy #${l.policyId}`}</span>
                    <span className="font-bold tabular-money">{formatINR(l.principalRequested)}</span>
                  </div>
                </Link>
              ))}
              {pendingSurrenders.slice(0, 3).map((s) => (
                <Link key={`s-${s.id}`} href="/surrenders" className="block rounded-[16px] nb-border bg-white p-3.5 hover:bg-[#EEF3FF]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">Surrender · {s.policyNumber || `Policy #${s.policyId}`}</span>
                    <span className="font-bold tabular-money">{formatINR(s.netPayable)}</span>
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
