'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Skull, AlertTriangle, FileWarning, Landmark } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { formatDate, formatINR } from '@/lib/format';
import { Button, Card, EmptyState, Skeleton, StatCard, StatusChip } from '@/components/ui';

export default function ClaimsOfficerHomePage() {
  const { data: claimsData, isLoading: loadingClaims, isError: claimsError, error: claimsErrObj, refetch: refetchClaims } = useQuery({
    queryKey: ['claimsOfficer', 'claims'],
    queryFn: () => apiFetch('/claims?status=REGISTERED&limit=20'),
  });

  const { data: surrendersData, isError: surrendersError } = useQuery({
    queryKey: ['claimsOfficer', 'surrenders'],
    queryFn: () => apiFetch('/surrenders?status=PENDING&limit=20', { skipAuthRedirect: true }),
  });

  const { data: loansData, isError: loansError } = useQuery({
    queryKey: ['claimsOfficer', 'loans'],
    queryFn: () => apiFetch('/loans?status=REQUESTED&limit=20', { skipAuthRedirect: true }),
  });

  const claims = claimsData?.items || [];
  const earlyCount = claims.filter((c) => c.isEarlyClaim).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Claims & Benefits Desk</h1>
          <p className="text-sm text-black/70">Review death claims, early-claim investigations, surrenders, and policy loans.</p>
        </div>
        <Link href="/claims/new">
          <Button>Register death claim</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Pending Death Claims" value={claimsData?.total ?? claims.length} icon={Skull} tone="coral" href="/claims" />
        <StatCard label="Early-Claim Flags" value={earlyCount} icon={AlertTriangle} tone="marigold" href="/claims" />
        <StatCard
          label="Pending Surrenders"
          value={surrendersError ? '—' : surrendersData?.total ?? 0}
          icon={FileWarning}
          tone="lilac"
          href="/surrenders"
        />
        <StatCard
          label="Pending Loans"
          value={loansError ? '—' : loansData?.total ?? 0}
          icon={Landmark}
          tone="mint"
          href="/loans"
        />
      </div>

      <Card title="Registered Claims Awaiting Decision" action={<Link href="/claims" className="text-sm font-bold text-[#2B4EFF] hover:underline">View all</Link>}>
        {loadingClaims ? (
          <Skeleton className="h-44" />
        ) : claimsError ? (
          <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">{claimsErrObj?.message || 'Could not load pending claims.'}</span>
            <Button size="sm" variant="secondary" onClick={() => refetchClaims()}>Retry</Button>
          </div>
        ) : !claims.length ? (
          <EmptyState title="No pending claims" description="All registered death claims have been decided." />
        ) : (
          <div className="space-y-3">
            {claims.slice(0, 6).map((c) => (
              <Link key={c.id} href={`/claims/${c.id}`} className="block rounded-[16px] nb-border bg-white p-4 hover:bg-[#EEF3FF]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold">
                    {c.claimNumber} · {c.policyNumber} ({c.proposerName})
                  </div>
                  <div className="flex items-center gap-2">
                    {c.isEarlyClaim && <StatusChip status="PENDING" label="Early Claim" />}
                    <StatusChip status={c.status} />
                  </div>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between text-xs text-black/70">
                  <span>Died {formatDate(c.dateOfDeath)} · State: {c.stateAtDeath}</span>
                  <span className="font-bold text-black tabular-money">Net {formatINR(c.netPayable)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
