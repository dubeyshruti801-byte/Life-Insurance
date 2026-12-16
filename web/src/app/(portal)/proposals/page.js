'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../layout';
import { Button, Card, DataTable, Select, Skeleton, StatusChip } from '@/components/ui';

export default function ProposalsPage() {
  const { user } = usePortalUser();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (status) qs.set('status', status);
  if (search) qs.set('search', search);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['proposals', qs.toString()],
    queryFn: () => apiFetch(`/proposals?${qs.toString()}`),
  });

  const canCreate = ['AGENT', 'UNDERWRITER'].includes(user?.role);

  const columns = [
    {
      key: 'proposalNumber',
      label: 'Proposal #',
      render: (r) => (
        <Link href={`/proposals/${r.id}`} className="font-bold text-[#2B4EFF] hover:underline">
          {r.proposalNumber}
        </Link>
      ),
    },
    { key: 'proposerName', label: 'Proposer' },
    { key: 'planName', label: 'Plan' },
    { key: 'sumAssured', label: 'Sum Assured', type: 'money' },
    { key: 'installmentPremium', label: 'Instalment', type: 'money' },
    { key: 'paymentMode', label: 'Mode' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusChip status={r.status} />,
    },
    {
      key: 'firstReceiptNumber',
      label: 'First Receipt',
      render: (r) => r.firstReceiptNumber || '—',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Proposals</h1>
        {canCreate && <Link href="/proposals/new"><Button>New proposal</Button></Link>}
      </div>

      <Card>
        <div className="max-w-xs mb-4">
          <Select
            label="Status"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'PENDING', label: 'Pending' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'DECLINED', label: 'Declined' },
              { value: 'ISSUED', label: 'Issued' },
            ]}
          />
        </div>
        {isLoading ? (
          <Skeleton className="h-48" />
        ) : isError ? (
          <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">{error?.message || 'Failed to load proposals.'}</span>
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
