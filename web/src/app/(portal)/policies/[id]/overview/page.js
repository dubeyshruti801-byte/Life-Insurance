'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../../../layout';
import { formatDate, formatINR } from '@/lib/format';
import { Button, Card, EmptyState, Skeleton, StatCard, StatusChip } from '@/components/ui';

export default function PolicyOverviewPage() {
  const { id } = useParams();
  const { user } = usePortalUser();
  const { data: p, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['policies', id],
    queryFn: () => apiFetch(`/policies/${id}`),
  });

  if (isLoading) return <Skeleton className="h-64" />;
  if (isError || !p) {
    return (
      <EmptyState
        title="Policy not found"
        description={error?.message || 'Unable to load policy.'}
        action={<Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button>}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Status" value={p.status.replaceAll('_', ' ')} tone={p.status === 'IN_FORCE' ? 'mint' : p.status === 'LAPSED' ? 'coral' : 'lilac'} />
        <StatCard label="Sum Assured" value={p.sumAssured} isMoney />
        <StatCard
          label="Next Due"
          value={p.nextDue ? p.nextDue.amount : 0}
          isMoney
          tone="marigold"
          hint={p.nextDue ? formatDate(p.nextDue.dueDate) : 'All paid'}
        />
        <StatCard label="Years Paid" value={`${p.yearsPaid} / ${p.termYears} yrs`} hint={`Overdue: ${p.overdueCount}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Policy & Proposer" action={<StatusChip status={p.status} />}>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="min-w-0"><dt className="text-black/65">Policy Number</dt><dd className="font-bold break-words">{p.policyNumber}</dd></div>
            <div className="min-w-0"><dt className="text-black/65">Plan</dt><dd className="font-bold break-words">{p.plan.name} ({p.plan.planType})</dd></div>
            <div className="min-w-0"><dt className="text-black/65">Proposer</dt><dd className="font-bold break-words">{p.proposer.fullName}</dd></div>
            <div className="min-w-0"><dt className="text-black/65">Mobile / PAN</dt><dd className="font-bold break-words">{p.proposer.mobile} · {p.proposer.pan}</dd></div>
            <div className="min-w-0"><dt className="text-black/65">Commencement</dt><dd className="font-bold">{formatDate(p.commencementDate)}</dd></div>
            <div className="min-w-0"><dt className="text-black/65">Maturity</dt><dd className="font-bold">{formatDate(p.maturityDate)}</dd></div>
            <div className="min-w-0"><dt className="text-black/65">Instalment ({p.paymentMode})</dt><dd className="font-bold tabular-money">{formatINR(p.installmentPremium)}</dd></div>
            {p.paidUpSumAssured !== null && (
              <div className="min-w-0"><dt className="text-black/65">Paid-Up Sum Assured</dt><dd className="font-bold tabular-money">{formatINR(p.paidUpSumAssured)}</dd></div>
            )}
          </dl>
        </Card>

        <Card title="Nominees">
          <div className="space-y-2.5 text-sm">
            {(p.nominees || []).map((n) => (
              <div key={n.id} className="rounded-[14px] nb-border bg-white p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold break-words">{n.fullName} ({n.relation})</div>
                  <div className="text-xs text-black/65 break-words">DOB {formatDate(n.dateOfBirth)}{n.appointeeName ? ` · Appointee: ${n.appointeeName}` : ''}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {n.isDeceased && <StatusChip status="LAPSED" label="Deceased" />}
                  <span className="font-bold">{n.sharePercent}%</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Lifecycle Actions" subtitle={`Available actions for ${user?.role?.replaceAll('_', ' ') || 'your role'}`}>
        <div className="flex flex-wrap gap-3">
          <Link href={`/policies/${id}/schedule`}><Button size="sm" variant="secondary">View Schedule</Button></Link>
          <Link href={`/policies/${id}/receipts`}><Button size="sm" variant="secondary">View Receipts</Button></Link>
          <Link href={`/policies/${id}/timeline`}><Button size="sm" variant="secondary">Status Timeline</Button></Link>
          <Link href={`/policies/${id}/maturity`}><Button size="sm" variant="secondary">Maturity Projection</Button></Link>
          {p.status === 'IN_FORCE' && ['CASHIER', 'AGENT'].includes(user?.role) && (
            <Link href={`/receipts/new?policyId=${id}`}><Button size="sm" variant="mint">Collect Renewal</Button></Link>
          )}
          {p.status === 'LAPSED' && (
            <Link href={`/policies/${id}/revival`}><Button size="sm" variant="accent">Revival Quote & Request</Button></Link>
          )}
          {['IN_FORCE', 'PAID_UP'].includes(p.status) && ['CUSTOMER', 'AGENT'].includes(user?.role) && (
            <Link href={`/policies/${id}/surrender`}><Button size="sm" variant="secondary">Surrender</Button></Link>
          )}
          {p.status === 'IN_FORCE' && user?.role === 'CUSTOMER' && (
            <Link href={`/policies/${id}/loan`}><Button size="sm" variant="secondary">Policy Loan</Button></Link>
          )}
          {['IN_FORCE', 'PAID_UP', 'LAPSED'].includes(p.status) && ['AGENT', 'CLAIMS_OFFICER', 'ADMIN'].includes(user?.role) && (
            <Link href={`/policies/${id}/claim`}><Button size="sm" variant="danger">Register Death Claim</Button></Link>
          )}
        </div>
      </Card>
    </div>
  );
}
