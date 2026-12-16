'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { FileText, Clock, CheckCircle2, RefreshCw } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, Skeleton, StatCard, StatusChip } from '@/components/ui';

export default function UnderwriterHomePage() {
  const { data: propsData, isLoading } = useQuery({
    queryKey: ['uw', 'proposals'],
    queryFn: () => apiFetch('/proposals?limit=50'),
  });

  const { data: revivalsData } = useQuery({
    queryKey: ['uw', 'revivals'],
    queryFn: () => apiFetch('/revivals?status=PENDING&limit=20'),
  });

  const proposals = propsData?.items || [];
  const pending = proposals.filter((p) => p.status === 'PENDING');
  const awaitingReceipt = proposals.filter((p) => p.status === 'APPROVED' && !p.firstReceiptId);
  const readyToIssue = proposals.filter((p) => p.status === 'APPROVED' && p.firstReceiptId);
  const pendingRevivals = revivalsData?.items || [];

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
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Pending Proposals" value={pending.length} icon={FileText} tone="marigold" href="/proposals?status=PENDING" />
          <StatCard label="Awaiting First Receipt" value={awaitingReceipt.length} icon={Clock} tone="lilac" href="/proposals?status=APPROVED" />
          <StatCard label="Ready to Issue" value={readyToIssue.length} icon={CheckCircle2} tone="mint" href="/proposals?status=APPROVED" />
          <StatCard label="Pending Revivals" value={pendingRevivals.length} icon={RefreshCw} tone="coral" href="/revivals" />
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
