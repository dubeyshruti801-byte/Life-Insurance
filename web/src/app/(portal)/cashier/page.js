'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Receipt, RefreshCw, FileText } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { formatDate, formatINR } from '@/lib/format';
import { Button, Card, EmptyState, Skeleton, StatCard, StatusChip } from '@/components/ui';

export default function CashierHomePage() {
  const { data: dashData } = useQuery({
    queryKey: ['dashboard', 'cashier'],
    queryFn: () => apiFetch('/dashboard'),
  });

  const { data: receiptsData, isLoading: loadingReceipts, isError: receiptsErr, error: receiptsErrObj, refetch: refetchReceipts } = useQuery({
    queryKey: ['cashier', 'receipts'],
    queryFn: () => apiFetch('/receipts?limit=20'),
  });

  const { data: revivalsData, isLoading: loadingRevivals, isError: revErr, error: revErrObj, refetch: refetchRevivals } = useQuery({
    queryKey: ['cashier', 'revivals'],
    queryFn: () => apiFetch('/revivals?status=APPROVED&limit=20'),
  });

  const { data: proposalsData, isError: propErr } = useQuery({
    queryKey: ['cashier', 'proposals'],
    queryFn: () => apiFetch('/proposals?status=APPROVED&limit=100'),
  });

  const receipts = receiptsData?.items || [];
  const totalCollected = dashData?.premiumCollected ?? receipts.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const revivals = revivalsData?.items || [];
  const awaitingFirstReceipt = (proposalsData?.items || []).filter((p) => !p.firstReceiptId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Cashier Desk</h1>
          <p className="text-sm text-black/70">Collect renewal premiums, first premiums, and approved revival payments.</p>
        </div>
        <Link href="/receipts/new">
          <Button>Record payment</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Month Premium Collected" value={totalCollected} isMoney icon={Receipt} tone="mint" href="/receipts" />
        <StatCard label="Approved Revivals Awaiting Payment" value={revErr ? '—' : revivalsData?.total ?? revivals.length} icon={RefreshCw} tone="marigold" href="/revivals" />
        <StatCard
          label="Proposals Awaiting First Receipt"
          value={propErr ? '—' : awaitingFirstReceipt.length}
          icon={FileText}
          tone="lilac"
          href="/proposals?status=APPROVED"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Approved Revivals Awaiting Payment" action={<Link href="/revivals" className="text-sm font-bold text-[#2B4EFF] hover:underline">View all</Link>}>
          {loadingRevivals ? (
            <Skeleton className="h-36" />
          ) : revErr ? (
            <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold">{revErrObj?.message || 'Could not load approved revivals.'}</span>
              <Button size="sm" variant="secondary" onClick={() => refetchRevivals()}>Retry</Button>
            </div>
          ) : !revivals.length ? (
            <EmptyState title="No pending revival payments" description="Approved revivals will appear here for collection." />
          ) : (
            <div className="space-y-3">
              {revivals.slice(0, 5).map((rr) => (
                <div key={rr.id} className="rounded-[16px] nb-border bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold break-words">{rr.policyNumber} — {rr.proposerName}</div>
                    <div className="text-xs text-black/65">Requested {formatDate(rr.requestDate)}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <span className="font-bold tabular-money">{formatINR(rr.totalAmount)}</span>
                    <Link href="/revivals">
                      <Button size="sm">Collect</Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Recent Receipts" action={<Link href="/receipts" className="text-sm font-bold text-[#2B4EFF] hover:underline">View all</Link>}>
          {loadingReceipts ? (
            <Skeleton className="h-36" />
          ) : receiptsErr ? (
            <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold">{receiptsErrObj?.message || 'Could not load recent receipts.'}</span>
              <Button size="sm" variant="secondary" onClick={() => refetchReceipts()}>Retry</Button>
            </div>
          ) : !receipts.length ? (
            <EmptyState title="No receipts yet" description="Recorded receipts will appear here." />
          ) : (
            <div className="space-y-3">
              {receipts.slice(0, 5).map((r) => (
                <Link key={r.id} href={`/receipts/${r.id}`} className="block rounded-[16px] nb-border bg-white p-3.5 hover:bg-[#EEF3FF] transition-colors">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold min-w-0 break-words">{r.receiptNumber} · {r.policyNumber || 'First Premium'}</span>
                    <StatusChip status={r.receiptType === 'REVERSAL' ? 'LAPSED' : 'IN_FORCE'} label={r.receiptType} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-black/70">
                    <span>{formatDate(r.receiptDate)} · {r.paymentMethod}</span>
                    <span className="font-bold text-black tabular-money">{formatINR(r.amount)}</span>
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
