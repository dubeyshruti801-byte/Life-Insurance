'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Receipt, RefreshCw, FileText } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { formatDate, formatINR } from '@/lib/format';
import { Button, Card, EmptyState, Skeleton, StatCard, StatusChip } from '@/components/ui';
import { NbBarChartCard, NbDonutChartCard, WorkflowDiagramCard } from '@/components/charts/RoleCharts';

export default function CashierHomePage() {
  const { data: receiptsData, isLoading: loadingReceipts } = useQuery({
    queryKey: ['cashier', 'receipts'],
    queryFn: () => apiFetch('/receipts?limit=100'),
    refetchInterval: 15000,
  });

  const { data: revivalsData, isLoading: loadingRevivals } = useQuery({
    queryKey: ['cashier', 'revivals'],
    queryFn: () => apiFetch('/revivals?status=APPROVED&limit=20'),
    refetchInterval: 15000,
  });

  const { data: proposalsData, isLoading: loadingProposals } = useQuery({
    queryKey: ['cashier', 'proposals'],
    queryFn: () => apiFetch('/proposals?status=APPROVED&limit=50'),
    refetchInterval: 15000,
  });

  const receipts = receiptsData?.items || [];
  const totalCollected = receipts.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const revivals = revivalsData?.items || [];
  const awaitingFirstReceipt = (proposalsData?.items || []).filter((p) => !p.firstReceiptId);

  const byMethodChart = useMemo(() => {
    const map = {};
    for (const r of receipts) {
      map[r.paymentMethod] = (map[r.paymentMethod] || 0) + Number(r.amount || 0);
    }
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [receipts]);

  const byTypeChart = useMemo(() => {
    const map = {};
    const colors = { FIRST_PREMIUM: '#2B4EFF', RENEWAL: '#2EE6A6', REVIVAL: '#FFC229', REVERSAL: '#FF5C5C' };
    for (const r of receipts) {
      map[r.receiptType] = (map[r.receiptType] || 0) + 1;
    }
    return Object.entries(map).map(([k, v]) => ({
      name: k.replaceAll('_', ' '),
      value: v,
      color: colors[k] || '#BBA6FF',
    }));
  }, [receipts]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Cashier Desk</h1>
          <p className="text-sm text-black/70">Collect first premiums for approved proposals, renewal premiums, and approved revivals.</p>
        </div>
        <Link href="/receipts/new"><Button>Record renewal payment</Button></Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Net Collection" value={totalCollected} isMoney icon={Receipt} tone="mint" href="/receipts" />
        <StatCard label="Proposals Awaiting First Receipt" value={awaitingFirstReceipt.length} icon={FileText} tone="lilac" href="/proposals?status=APPROVED" />
        <StatCard label="Approved Revivals Awaiting Payment" value={revivals.length} icon={RefreshCw} tone="marigold" href="/revivals" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <NbBarChartCard title="Collection by Payment Method" subtitle="Live receipt totals" data={byMethodChart} isMoney color="#2EE6A6" />
        <NbDonutChartCard title="Receipts by Type" subtitle="Count of receipts" data={byTypeChart} />
      </div>

      <WorkflowDiagramCard
        title="Cashier Handoff Flow"
        steps={[
          { label: 'UW Approves Proposal', role: 'Underwriter' },
          { label: `Collect First Receipt (${awaitingFirstReceipt.length})`, role: 'Cashier', active: true },
          { label: 'UW Issues Policy', role: 'Underwriter' },
          { label: 'Collect Renewals / Revivals', role: 'Cashier', active: true },
        ]}
      />

      <Card
        title="Proposals Awaiting First Receipt"
        subtitle="Approved by Underwriter — click Collect to record first premium so Underwriter can issue"
        action={<Link href="/proposals" className="text-sm font-bold text-[#2B4EFF] hover:underline">All proposals</Link>}
      >
        {loadingProposals ? (
          <Skeleton className="h-32" />
        ) : !awaitingFirstReceipt.length ? (
          <EmptyState title="No proposals awaiting first premium" description="When Underwriter approves a proposal, it appears here for collection." />
        ) : (
          <div className="space-y-3">
            {awaitingFirstReceipt.map((p) => (
              <div key={p.id} className="rounded-[16px] nb-border bg-white p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold">{p.proposalNumber} · {p.proposerName}</div>
                  <div className="text-xs text-black/65">{p.planName} ({p.paymentMode}) · Instalment {formatINR(p.installmentPremium)}</div>
                </div>
                <Link href={`/proposals/${p.id}`}>
                  <Button size="sm">Collect First Receipt →</Button>
                </Link>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Approved Revivals Awaiting Payment" action={<Link href="/revivals" className="text-sm font-bold text-[#2B4EFF] hover:underline">View all</Link>}>
          {loadingRevivals ? (
            <Skeleton className="h-36" />
          ) : !revivals.length ? (
            <EmptyState title="No pending revival payments" description="Approved revivals will appear here for collection." />
          ) : (
            <div className="space-y-3">
              {revivals.slice(0, 5).map((rr) => (
                <div key={rr.id} className="rounded-[16px] nb-border bg-white p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold">{rr.policyNumber} — {rr.proposerName}</div>
                    <div className="text-xs text-black/65">Requested {formatDate(rr.requestDate)}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold tabular-money">{formatINR(rr.totalAmount)}</span>
                    <Link href="/revivals"><Button size="sm">Collect</Button></Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Recent Receipts" action={<Link href="/receipts" className="text-sm font-bold text-[#2B4EFF] hover:underline">View all</Link>}>
          {loadingReceipts ? (
            <Skeleton className="h-36" />
          ) : !receipts.length ? (
            <EmptyState title="No receipts yet" description="Recorded receipts will appear here." />
          ) : (
            <div className="space-y-3">
              {receipts.slice(0, 5).map((r) => (
                <Link key={r.id} href={`/receipts/${r.id}`} className="block rounded-[16px] nb-border bg-white p-3.5 hover:bg-[#EEF3FF]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{r.receiptNumber} · {r.policyNumber || 'First Premium'}</span>
                    <StatusChip status={r.receiptType === 'REVERSAL' ? 'LAPSED' : 'IN_FORCE'} label={r.receiptType} />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-black/70">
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
