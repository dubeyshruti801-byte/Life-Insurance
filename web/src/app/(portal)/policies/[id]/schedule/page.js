'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, DataTable, Select, Skeleton, StatusChip } from '@/components/ui';

export default function PolicySchedulePage() {
  const { id } = useParams();
  const [status, setStatus] = useState('');

  const qs = status ? `?status=${status}` : '';
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['policies', id, 'schedule', status],
    queryFn: () => apiFetch(`/policies/${id}/schedule${qs}`),
  });

  const columns = [
    { key: 'installmentNumber', label: '#' },
    { key: 'dueDate', label: 'Due Date', type: 'date' },
    { key: 'amount', label: 'Amount', type: 'money' },
    { key: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> },
    { key: 'paidDate', label: 'Paid Date', type: 'date' },
    { key: 'receiptNumber', label: 'Receipt #' },
  ];

  return (
    <Card title="Instalment Schedule">
      <div className="max-w-xs mb-4">
        <Select
          label="Filter status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={[
            { value: '', label: 'All' },
            { value: 'DUE', label: 'Due' },
            { value: 'PAID', label: 'Paid' },
          ]}
        />
      </div>
      {isLoading ? (
        <Skeleton className="h-56" />
      ) : isError ? (
        <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-semibold">{error?.message || 'Failed to load instalment schedule.'}</span>
          <Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button>
        </div>
      ) : (
        <DataTable columns={columns} rows={data?.items || []} />
      )}
    </Card>
  );
}
