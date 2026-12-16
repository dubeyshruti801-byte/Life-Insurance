'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../../layout';
import { formatDate, formatINR } from '@/lib/format';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Skeleton,
  StatusChip,
  TextArea,
  useToast,
} from '@/components/ui';

export default function ReceiptDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = usePortalUser();
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [reverseOpen, setReverseOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reverseErr, setReverseErr] = useState('');

  const { data: receipt, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['receipts', id],
    queryFn: () => apiFetch(`/receipts/${id}`),
  });

  const reverseMut = useMutation({
    mutationFn: () =>
      apiFetch(`/receipts/${id}/reverse`, {
        method: 'POST',
        body: { reason },
      }),
    onSuccess: (res) => {
      push(`Reversal ${res.receiptNumber} created.`, 'mint');
      setReverseOpen(false);
      for (const key of [['receipts'], ['installments'], ['policies'], ['proposals'], ['cashier'], ['agent'], ['customer'], ['dashboard'], ['reports']]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
      router.push(`/receipts/${res.id}`);
    },
    onError: (err) => {
      setReverseErr(err.message || 'Could not reverse receipt.');
    },
  });

  if (isLoading) return <Skeleton className="h-64" />;
  if (isError || !receipt) {
    return (
      <EmptyState
        title="Receipt not found"
        description={error?.message || 'Unable to load receipt.'}
        action={<Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button>}
      />
    );
  }

  const canReverse =
    user?.role === 'CASHIER' &&
    receipt.receiptType !== 'REVERSAL' &&
    !receipt.reversedById;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">{receipt.receiptNumber}</h1>
          <p className="text-sm text-black/70">Issued on {formatDate(receipt.receiptDate)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StatusChip
            status={receipt.receiptType === 'REVERSAL' ? 'LAPSED' : 'IN_FORCE'}
            label={receipt.receiptType}
          />
          {canReverse && (
            <Button variant="danger" size="sm" onClick={() => setReverseOpen(true)}>
              Reverse receipt
            </Button>
          )}
        </div>
      </div>

      <Card title="Receipt Summary">
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="font-semibold text-black/65">Amount</dt>
            <dd className="mt-0.5 font-display text-xl font-extrabold tabular-money">{formatINR(receipt.amount)}</dd>
          </div>
          <div>
            <dt className="font-semibold text-black/65">Policy</dt>
            <dd className="mt-0.5 font-bold">
              {receipt.policyId ? (
                <Link href={`/policies/${receipt.policyId}/overview`} className="text-[#2B4EFF] hover:underline">
                  {receipt.policyNumber}
                </Link>
              ) : (
                'First premium (proposal)'
              )}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-black/65">Customer</dt>
            <dd className="mt-0.5 font-semibold">{receipt.proposerName || '—'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-black/65">Payment Method</dt>
            <dd className="mt-0.5 font-semibold">
              {receipt.paymentMethod}
              {receipt.referenceNumber ? ` (${receipt.referenceNumber})` : ''}
            </dd>
          </div>
          {receipt.reason && (
            <div className="sm:col-span-2">
              <dt className="font-semibold text-black/65">Reason</dt>
              <dd className="mt-0.5 font-semibold">{receipt.reason}</dd>
            </div>
          )}
          {receipt.reversesReceiptId && (
            <div className="sm:col-span-2">
              <dt className="font-semibold text-black/65">Reverses Original Receipt</dt>
              <dd className="mt-0.5 font-bold">
                <Link href={`/receipts/${receipt.reversesReceiptId}`} className="text-[#2B4EFF] hover:underline">
                  {receipt.reversesReceiptNumber || `#${receipt.reversesReceiptId}`}
                </Link>
              </dd>
            </div>
          )}
          {receipt.reversedById && (
            <div className="sm:col-span-2">
              <dt className="font-semibold text-black/65">Reversed By</dt>
              <dd className="mt-0.5 font-bold">
                <Link href={`/receipts/${receipt.reversedById}`} className="text-[#FF5C5C] hover:underline">
                  {receipt.reversedByNumber}
                </Link>
              </dd>
            </div>
          )}
        </dl>
      </Card>

      {receipt.allocations?.length > 0 && (
        <Card title="Allocated Instalments">
          <div className="divide-y-2 divide-black/10 text-sm">
            {receipt.allocations.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <span className="font-bold">Instalment #{a.installmentNumber}</span>
                  <span className="ml-2 text-black/65">Due {formatDate(a.dueDate)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <StatusChip status={a.status} />
                  <span className="font-bold tabular-money">{formatINR(a.amount)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={reverseOpen}
        onClose={() => setReverseOpen(false)}
        onConfirm={() => {
          setReverseErr('');
          reverseMut.mutate();
        }}
        title="Reverse Receipt"
        message="This will create a negative REVERSAL receipt and reopen all allocated instalments as DUE."
        confirmLabel="Confirm reversal"
        loading={reverseMut.isPending}
      >
        <div className="mt-4 space-y-2">
          {reverseErr && <p className="text-xs font-bold text-[#D62828]">{reverseErr}</p>}
          <TextArea
            label="Reversal reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Cheque dishonoured"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
