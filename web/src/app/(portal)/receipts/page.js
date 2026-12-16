'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../layout';
import { Button, Card, DataTable, DateField, Select, Skeleton, StatusChip } from '@/components/ui';

export default function ReceiptsPage() {
  const { user } = usePortalUser();
  const [search, setSearch] = useState('');
  const [receiptType, setReceiptType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (search) qs.set('search', search);
  if (receiptType) qs.set('receiptType', receiptType);
  if (from) qs.set('from', from);
  if (to) qs.set('to', to);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['receipts', qs.toString()],
    queryFn: () => apiFetch(`/receipts?${qs.toString()}`),
  });

  const canCollect = ['CASHIER', 'AGENT'].includes(user?.role);

  const columns = [
    {
      key: 'receiptNumber',
      label: 'Receipt #',
      render: (row) => (
        <Link href={`/receipts/${row.id}`} className="font-bold text-[#2B4EFF] hover:underline">
          {row.receiptNumber}
        </Link>
      ),
    },
    {
      key: 'policyNumber',
      label: 'Policy',
      render: (row) =>
        row.policyId ? (
          <Link href={`/policies/${row.policyId}/overview`} className="font-semibold hover:underline">
            {row.policyNumber}
          </Link>
        ) : (
          'Proposal'
        ),
    },
    { key: 'proposerName', label: 'Customer' },
    {
      key: 'receiptType',
      label: 'Type',
      render: (row) => <StatusChip status={row.receiptType === 'REVERSAL' ? 'LAPSED' : 'IN_FORCE'} label={row.receiptType} />,
    },
    { key: 'paymentMethod', label: 'Method' },
    { key: 'receiptDate', label: 'Date', type: 'date' },
    { key: 'amount', label: 'Amount', type: 'money' },
    {
      key: 'reversedByNumber',
      label: 'Reversal',
      render: (row) =>
        row.reversedById ? (
          <Link href={`/receipts/${row.reversedById}`} className="text-xs font-bold text-[#FF5C5C] hover:underline">
            Reversed ({row.reversedByNumber})
          </Link>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Receipts</h1>
          <p className="text-sm text-black/70">View premium receipts, revival payments, and reversals.</p>
        </div>
        {canCollect && (
          <Link href="/receipts/new">
            <Button>Record payment</Button>
          </Link>
        )}
      </div>

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <Select
            label="Receipt type"
            value={receiptType}
            onChange={(e) => {
              setReceiptType(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All types' },
              { value: 'FIRST_PREMIUM', label: 'First premium' },
              { value: 'RENEWAL', label: 'Renewal' },
              { value: 'REVIVAL', label: 'Revival' },
              { value: 'REVERSAL', label: 'Reversal' },
            ]}
          />
          <DateField
            label="From"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
          <DateField
            label="To"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {isLoading ? (
          <Skeleton className="h-56" />
        ) : isError ? (
          <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">{error?.message || 'Failed to load receipts.'}</span>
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
            searchPlaceholder="Search receipt #, policy #, customer..."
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
