'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../../../layout';
import { formatDate, formatINR } from '@/lib/format';
import {
  Breakdown,
  Button,
  Card,
  EmptyState,
  Skeleton,
  StatCard,
  StatusChip,
  useToast,
} from '@/components/ui';

export default function PolicySurrenderPage() {
  const { id } = useParams();
  const { user } = usePortalUser();
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [reqErr, setReqErr] = useState('');

  const { data: val, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['surrenders', 'value', id],
    queryFn: () => apiFetch(`/surrenders/value/${id}`),
  });

  const { data: listData } = useQuery({
    queryKey: ['surrenders', 'policy', id],
    queryFn: () => apiFetch(`/surrenders?policyId=${id}`, { skipAuthRedirect: true }),
  });

  const reqMut = useMutation({
    mutationFn: () =>
      apiFetch('/surrenders', {
        method: 'POST',
        body: { policyId: Number(id) },
      }),
    onSuccess: () => {
      push('Surrender request submitted.', 'mint');
      for (const key of [['surrenders'], ['claimsOfficer'], ['policies'], ['dashboard'], ['reports']]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
    onError: (err) => setReqErr(err.message || 'Could not submit surrender request.'),
  });

  if (isLoading) return <Skeleton className="h-64" />;

  if (isError) {
    const is501 = error?.status === 501;
    return (
      <EmptyState
        title={is501 ? 'Surrender API not available' : 'Surrender value unavailable'}
        description={error?.message || 'Unable to compute surrender value.'}
        action={!is501 ? <Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button> : undefined}
      />
    );
  }

  const requests = listData?.items || [];
  const hasPending = requests.some((r) => r.status === 'PENDING');
  const canRequest = ['AGENT', 'CUSTOMER'].includes(user?.role);

  return (
    <div className="space-y-6">
      <Card title="Surrender Value Breakdown" subtitle="BR-12: Higher of GSV and SSV minus open loan">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
          <StatCard label="GSV" value={val.gsv} isMoney />
          <StatCard label="SSV" value={val.ssv} isMoney tone="lilac" />
          <StatCard label="Loan Outstanding" value={val.loanOutstanding} isMoney tone="marigold" />
          <StatCard label="Net Payable" value={val.netPayable} isMoney tone="mint" />
        </div>

        <Breakdown
          title="Show surrender working (BR-12)"
          steps={[
            { label: 'Guaranteed Surrender Value (GSV)', rule: 'BR-12: 30% of premiums excluding year 1', value: val.gsv },
            { label: 'Special Surrender Value (SSV)', rule: `BR-12: Paid-up value × factor (${val.factor ?? '—'})`, value: val.ssv },
            { label: 'Surrender Value (max of GSV, SSV)', rule: 'BR-12', value: val.surrenderValue },
            { label: 'Loan Outstanding Deducted', rule: 'BR-13', value: val.loanOutstanding },
          ]}
          totalLabel="Net Surrender Payable"
          totalAmount={val.netPayable}
        />

        {canRequest && !hasPending && val.eligible !== false && (
          <div className="mt-5 space-y-3 border-t-2 border-black pt-4">
            {reqErr && <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{reqErr}</div>}
            <Button onClick={() => reqMut.mutate()} loading={reqMut.isPending}>
              Request surrender
            </Button>
          </div>
        )}
      </Card>

      {requests.length > 0 && (
        <Card title="Surrender Requests">
          <div className="space-y-3">
            {requests.map((r) => (
              <div key={r.id} className="rounded-[16px] nb-border bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-bold">Request #{r.id} — {formatDate(r.requestDate)}</div>
                  <div className="text-sm text-black/75">
                    Surrender Value {formatINR(r.surrenderValue)} · Net {formatINR(r.netPayable)}
                  </div>
                </div>
                <StatusChip status={r.status} />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
