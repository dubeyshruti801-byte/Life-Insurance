'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, DataTable, Select, Skeleton, StatusChip } from '@/components/ui';

export default function PoliciesPage() {
  const [status, setStatus] = useState('');
  const [planId, setPlanId] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (status) qs.set('status', status);
  if (planId) qs.set('planId', planId);
  if (search) qs.set('search', search);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['policies', qs.toString()],
    queryFn: () => apiFetch(`/policies?${qs.toString()}`),
  });

  const { data: plansData } = useQuery({
    queryKey: ['plans', 'filter'],
    queryFn: () => apiFetch('/plans'),
  });

  const columns = [
    {
      key: 'policyNumber',
      label: 'Policy #',
      render: (r) => (
        <Link href={`/policies/${r.id}/overview`} className="font-bold text-[#2B4EFF] hover:underline">
          {r.policyNumber}
        </Link>
      ),
    },
    { key: 'proposerName', label: 'Policyholder' },
    { key: 'proposerPan', label: 'PAN (Masked)' },
    { key: 'planName', label: 'Plan' },
    { key: 'sumAssured', label: 'Sum Assured', type: 'money' },
    { key: 'paymentMode', label: 'Mode' },
    { key: 'maturityDate', label: 'Maturity', type: 'date' },
    { key: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Policies</h1>

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mb-4">
          <Select
            label="Status"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'IN_FORCE', label: 'In Force' },
              { value: 'LAPSED', label: 'Lapsed' },
              { value: 'PAID_UP', label: 'Paid-Up' },
              { value: 'SURRENDERED', label: 'Surrendered' },
              { value: 'FORECLOSED', label: 'Foreclosed' },
              { value: 'MATURED', label: 'Matured' },
              { value: 'DEATHCLAIMED', label: 'Death Claimed' },
            ]}
          />
          <Select
            label="Plan"
            value={planId}
            onChange={(e) => { setPlanId(e.target.value); setPage(1); }}
            options={[
              { value: '', label: 'All plans' },
              ...((plansData?.items || []).map((p) => ({ value: String(p.id), label: p.name }))),
            ]}
          />
        </div>

        {isLoading ? (
          <Skeleton className="h-56" />
        ) : isError ? (
          <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">{error?.message || 'Failed to load policies.'}</span>
            <Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={data?.items || []}
            search={search}
            onSearchChange={(v) => { setSearch(v); setPage(1); }}
            page={page}
            limit={data?.limit || 20}
            total={data?.total || 0}
            onPageChange={setPage}
          />
        )}
      </Card>
    </div>
  );
}
