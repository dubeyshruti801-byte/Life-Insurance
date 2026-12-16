'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Users, FileText, CalendarClock, Calculator } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { formatDate, formatINR } from '@/lib/format';
import { Button, Card, Skeleton, StatCard, StatusChip } from '@/components/ui';

export default function AgentHomePage() {
  const { data: proposersData } = useQuery({
    queryKey: ['agent', 'proposers'],
    queryFn: () => apiFetch('/proposers?limit=50'),
  });

  const { data: proposalsData, isLoading } = useQuery({
    queryKey: ['agent', 'proposals'],
    queryFn: () => apiFetch('/proposals?limit=50'),
  });

  const { data: duesData } = useQuery({
    queryKey: ['agent', 'dues'],
    queryFn: () => apiFetch('/installments?status=DUE&limit=20'),
  });

  const proposers = proposersData?.items || [];
  const proposals = proposalsData?.items || [];
  const dues = duesData?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Agent Workspace</h1>
          <p className="text-sm text-black/70">Manage your customers, submit proposals, and follow up on due instalments.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/quote"><Button variant="secondary">Quick Quote</Button></Link>
          <Link href="/proposals/new"><Button>New Proposal</Button></Link>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-36" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="My Customers" value={proposers.length} icon={Users} tone="lilac" href="/policies" />
          <StatCard label="My Proposals" value={proposals.length} icon={FileText} tone="marigold" href="/proposals" />
          <StatCard label="Dues to Follow Up" value={dues.length} icon={CalendarClock} tone="coral" href="/installments" />
          <StatCard label="Quick Quote" value="BR-01–04" icon={Calculator} tone="mint" href="/quote" />
        </div>
      )}

      <Card title="Upcoming Customer Dues" action={<Link href="/installments" className="text-sm font-bold text-[#2B4EFF] hover:underline">Due list</Link>}>
        {!dues.length ? (
          <p className="text-sm text-black/70">No due instalments for your customers.</p>
        ) : (
          <div className="space-y-2.5">
            {dues.slice(0, 5).map((d) => (
              <div key={d.id} className="rounded-[16px] nb-border bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold break-words">{d.policyNumber} · {d.proposerName}</div>
                  <div className="text-xs text-black/65">Due {formatDate(d.dueDate)} · {d.proposerMobile}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                  <StatusChip status={d.lapseRisk} />
                  <span className="font-bold tabular-money">{formatINR(d.amount)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
