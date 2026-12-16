'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { FileText, Clock, CheckCircle2, RefreshCw } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, EmptyState, Skeleton, StatCard, StatusChip } from '@/components/ui';

export default function UnderwriterHomePage() {
  const { data: pendingData, isLoading: loadingPending, isError: pendingErr, error: pendingErrObj, refetch: refetchPending } = useQuery({
    queryKey: ['uw', 'proposals', 'PENDING'],
    queryFn: () => apiFetch('/proposals?status=PENDING&limit=1'),
  });

  const { data: approvedData, isLoading: loadingApproved, isError: approvedErr, error: approvedErrObj, refetch: refetchApproved } = useQuery({
    queryKey: ['uw', 'proposals', 'APPROVED'],
    queryFn: () => apiFetch('/proposals?status=APPROVED&limit=100'),
  });

  const { data: revivalsData, isError: revErr } = useQuery({
    queryKey: ['uw', 'revivals'],
    queryFn: () => apiFetch('/revivals?status=PENDING&limit=1'),
  });

  const approvedProposals = approvedData?.items || [];
  const awaitingReceipt = approvedProposals.filter((p) => !p.firstReceiptId);
  const readyToIssue = approvedProposals.filter((p) => p.firstReceiptId);
  const isLoading = loadingPending || loadingApproved;
  const isError = pendingErr || approvedErr;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Underwriter Workbench</h1>
          <p className="text-sm text-black/70">Review proposals, issue paid policies, and decide revival requests.</p>
        </div>
        <Link href="/proposals/new"><Button>New proposal</Button></Link>
      </div>

      {isLoading ? (
        <Skeleton className="h-36" />
      ) : isError ? (
        <EmptyState
          title="Could not load underwriter queue"
          description={pendingErrObj?.message || approvedErrObj?.message || 'Unable to load proposals.'}
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                refetchPending();
                refetchApproved();
              }}
            >
              Retry
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Pending Proposals" value={pendingData?.total ?? 0} icon={FileText} tone="marigold" href="/proposals?status=PENDING" />
          <StatCard label="Awaiting First Receipt" value={awaitingReceipt.length} icon={Clock} tone="lilac" href="/proposals?status=APPROVED" />
          <StatCard label="Ready to Issue" value={readyToIssue.length} icon={CheckCircle2} tone="mint" href="/proposals?status=APPROVED" />
          <StatCard label="Pending Revivals" value={revErr ? '—' : revivalsData?.total ?? 0} icon={RefreshCw} tone="coral" href="/revivals" />
        </div>
      )}

      <Card title="Ready to Issue Policies" action={<Link href="/proposals" className="text-sm font-bold text-[#2B4EFF] hover:underline">All proposals</Link>}>
        {!readyToIssue.length ? (
          <p className="text-sm text-black/70">No proposals with first receipt awaiting issue.</p>
        ) : (
          <div className="space-y-3">
            {readyToIssue.map((p) => (
              <Link key={p.id} href={`/proposals/${p.id}`} className="block rounded-[16px] nb-border bg-white p-3.5 hover:bg-[#EEF3FF] transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold min-w-0 break-words">{p.proposalNumber} · {p.proposerName} ({p.planName})</span>
                  <StatusChip status="APPROVED" label="Ready to Issue" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
