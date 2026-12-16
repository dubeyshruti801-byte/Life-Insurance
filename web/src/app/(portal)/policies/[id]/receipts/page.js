'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, DataTable, Skeleton, StatusChip } from '@/components/ui';

export default function PolicyReceiptsPage() {
  const { id } = useParams();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['policies', id, 'receipts'],
    queryFn: () => apiFetch(`/policies/${id}/receipts`),
  });

  const columns = [
    {
      key: 'receiptNumber',
      label: 'Receipt #',
      render: (r) => (
        <Link href={`/receipts/${r.id}`} className="font-bold text-[#2B4EFF] hover:underline">
          {r.receiptNumber}
        </Link>
      ),
    },
    {
      key: 'receiptType',
      label: 'Type',
      render: (r) => <StatusChip status={r.receiptType === 'REVERSAL' ? 'LAPSED' : 'IN_FORCE'} label={r.receiptType} />,
    },
    { key: 'receiptDate', label: 'Date', type: 'date' },
    { key: 'paymentMethod', label: 'Method' },
    { key: 'referenceNumber', label: 'Reference' },
    { key: 'amount', label: 'Amount', type: 'money' },
  ];

  return (
    <Card title="Policy Receipts">
      {isLoading ? (
        <Skeleton className="h-48" />
      ) : isError ? (
        <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-semibold">{error?.message || 'Failed to load policy receipts.'}</span>
          <Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button>
        </div>
      ) : (
        <DataTable columns={columns} rows={data?.items || []} />
      )}
    </Card>
  );
}
