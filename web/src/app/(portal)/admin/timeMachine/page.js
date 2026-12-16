'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, DateField, EmptyState, Skeleton, StatCard, useToast } from '@/components/ui';

export default function TimeMachinePage() {
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [nextDate, setNextDate] = useState('');
  const [lastJobResult, setLastJobResult] = useState(null);
  const [errMsg, setErrMsg] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['system', 'businessDate'],
    queryFn: () => apiFetch('/system/businessDate'),
  });

  const invalidateAllBusinessQueries = () => {
    for (const key of [
      ['system', 'businessDate'],
      ['dashboard'],
      ['policies'],
      ['installments'],
      ['revivals'],
      ['surrenders'],
      ['loans'],
      ['claims'],
      ['reports'],
      ['agent'],
      ['uw'],
      ['cashier'],
      ['claimsOfficer'],
      ['customer'],
    ]) {
      queryClient.invalidateQueries({ queryKey: key });
    }
  };

  const dateMut = useMutation({
    mutationFn: () =>
      apiFetch('/system/businessDate', {
        method: 'PUT',
        body: { businessDate: nextDate },
      }),
    onSuccess: (res) => {
      push(`Business date moved to ${res.businessDate}.`, 'mint');
      invalidateAllBusinessQueries();
    },
    onError: (err) => setErrMsg(err.message || 'Could not update business date.'),
  });

  const jobMut = useMutation({
    mutationFn: () => apiFetch('/system/runDailyJob', { method: 'POST' }),
    onSuccess: (res) => {
      setLastJobResult(res);
      push('Daily job completed!', 'mint');
      invalidateAllBusinessQueries();
    },
    onError: (err) => setErrMsg(err.message || 'Daily job failed.'),
  });

  if (isLoading) return <Skeleton className="h-56" />;
  if (isError || !data) {
    return (
      <EmptyState
        title="Could not load Time Machine"
        description={error?.message || 'Unable to fetch business date.'}
        action={<Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button>}
      />
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Time Machine (Demo Mode)</h1>
        <p className="text-sm text-black/70">Move the business date forward and run the daily lifecycle job (lapse, maturity, foreclosure).</p>
      </div>

      <Card title="Current Business Date" tone="marigold">
        <div className="font-display text-3xl font-extrabold">{data?.businessDate}</div>
        <p className="mt-1 text-xs font-semibold">
          Demo Mode: {data?.demoMode ? 'ENABLED (forward date changes allowed)' : 'DISABLED'}
        </p>
      </Card>

      <Card title="Advance Business Date & Run Daily Job">
        <div className="space-y-4">
          {errMsg && <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{errMsg}</div>}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-3">
            <DateField
              label="New business date (forward only)"
              value={nextDate || data?.businessDate || ''}
              onChange={(e) => setNextDate(e.target.value)}
            />
            <Button
              onClick={() => {
                setErrMsg('');
                dateMut.mutate();
              }}
              loading={dateMut.isPending}
              disabled={!nextDate || !data?.demoMode}
            >
              Set business date
            </Button>
            <Button
              variant="mint"
              onClick={() => {
                setErrMsg('');
                jobMut.mutate();
              }}
              loading={jobMut.isPending}
            >
              Run daily job
            </Button>
          </div>
        </div>
      </Card>

      {lastJobResult && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Lapsed" value={lastJobResult.lapsed} tone="coral" />
          <StatCard label="Paid-Up" value={lastJobResult.paidUp} tone="lilac" />
          <StatCard label="Matured" value={lastJobResult.matured} tone="mint" />
          <StatCard label="Foreclosed" value={lastJobResult.foreclosed} tone="marigold" />
        </div>
      )}
    </div>
  );
}
