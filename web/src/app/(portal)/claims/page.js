'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../layout';
import { Button, Card, DataTable, Select, Skeleton, StatusChip } from '@/components/ui';

export default function ClaimsListPage() {
  const { user } = usePortalUser();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (status) qs.set('status', status);
  if (search) qs.set('search', search);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['claims', qs.toString()],
    queryFn: () => apiFetch(`/claims?${qs.toString()}`),
  });

  const canRegister = ['AGENT', 'CLAIMS_OFFICER'].includes(user?.role);

  const columns = [
    {
      key: 'claimNumber',
      label: 'Claim #',
      render: (row) => (
        <Link href={`/claims/${row.id}`} className="font-bold text-[#2B4EFF] hover:underline">
          {row.claimNumber}
        </Link>
      ),
    },
    {
      key: 'policyNumber',
      label: 'Policy',
      render: (row) => (
        <Link href={`/policies/${row.policyId}/overview`} className="font-semibold hover:underline">
          {row.policyNumber}
        </Link>
      ),
    },
    { key: 'proposerName', label: 'Life Assured' },
    { key: 'dateOfDeath', label: 'Date of Death', type: 'date' },
    { key: 'stateAtDeath', label: 'State at Death' },
    {
      key: 'isEarlyClaim',
      label: 'Early',
      render: (row) =>
        row.isEarlyClaim ? <StatusChip status="PENDING" label="Early (<24m)" /> : 'No',
    },
    { key: 'netPayable', label: 'Net Payable', type: 'money' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusChip status={row.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Death Claims</h1>
          <p className="text-sm text-black/70">Register, investigate, and settle death claims with nominee splits.</p>
        </div>
        {canRegister && (
          <Link href="/claims/new">
            <Button>Register death claim</Button>
          </Link>
        )}
      </div>

      <Card>
        <div className="max-w-xs mb-4">
          <Select
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'REGISTERED', label: 'Registered' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'REJECTED', label: 'Rejected' },
            ]}
          />
        </div>

        {isLoading ? (
          <Skeleton className="h-56" />
        ) : isError ? (
          <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">{error?.message || 'Failed to load claims.'}</span>
            <Button size="sm" variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={data?.items || []}
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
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
