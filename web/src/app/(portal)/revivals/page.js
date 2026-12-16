'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../layout';
import { formatINR } from '@/lib/format';
import {
  Button,
  Card,
  DataTable,
  Modal,
  MoneyField,
  Select,
  Skeleton,
  StatusChip,
  TextArea,
  TextField,
  useToast,
} from '@/components/ui';

export default function RevivalsQueuePage() {
  const { user } = usePortalUser();
  const { push } = useToast();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [decisionTarget, setDecisionTarget] = useState(null);
  const [decisionType, setDecisionType] = useState('APPROVED');
  const [decisionReason, setDecisionReason] = useState('');

  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('UPI');
  const [payRef, setPayRef] = useState('');
  const [modalErr, setModalErr] = useState('');

  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (status) qs.set('status', status);
  if (search) qs.set('search', search);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['revivals', qs.toString()],
    queryFn: () => apiFetch(`/revivals?${qs.toString()}`),
  });

  const decideMut = useMutation({
    mutationFn: () =>
      apiFetch(`/revivals/${decisionTarget.id}/decision`, {
        method: 'PATCH',
        body: { decision: decisionType, reason: decisionReason || null },
      }),
    onSuccess: () => {
      push(`Revival ${decisionType.toLowerCase()}.`, 'mint');
      setDecisionTarget(null);
      setDecisionReason('');
      for (const key of [['revivals'], ['uw'], ['cashier'], ['policies'], ['dashboard']]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
    onError: (err) => setModalErr(err.message || 'Action failed.'),
  });

  const payMut = useMutation({
    mutationFn: () =>
      apiFetch(`/revivals/${payTarget.id}/payment`, {
        method: 'POST',
        body: {
          amount: Number(payAmount),
          paymentMethod: payMethod,
          referenceNumber: payMethod === 'CASH' ? null : payRef,
        },
      }),
    onSuccess: (res) => {
      push(`Policy revived! Receipt ${res.receiptNumber} issued.`, 'mint');
      setPayTarget(null);
      for (const key of [['revivals'], ['policies'], ['installments'], ['receipts'], ['uw'], ['cashier'], ['customer'], ['dashboard'], ['reports']]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
    onError: (err) => setModalErr(err.message || 'Payment failed.'),
  });

  const isUW = user?.role === 'UNDERWRITER';
  const isCashier = user?.role === 'CASHIER';

  const openPayModal = async (row) => {
    setModalErr('');
    setPayTarget(row);
    setPayRef('');
    try {
      const liveQuote = await apiFetch(`/revivals/quote/${row.policyId}`, { skipAuthRedirect: true });
      setPayAmount(String(liveQuote.totalAmount));
    } catch {
      setPayAmount(String(row.totalAmount));
    }
  };

  const columns = [
    {
      key: 'policyNumber',
      label: 'Policy',
      render: (row) => (
        <Link href={`/policies/${row.policyId}/revival`} className="font-bold text-[#2B4EFF] hover:underline">
          {row.policyNumber}
        </Link>
      ),
    },
    { key: 'proposerName', label: 'Customer' },
    { key: 'requestDate', label: 'Requested', type: 'date' },
    { key: 'daysElapsed', label: 'Days' },
    { key: 'totalAmount', label: 'Total', type: 'money' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusChip status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      render: (row) => (
        <div className="flex flex-wrap gap-2">
          {isUW && row.status === 'PENDING' && (
            <>
              <Button
                size="sm"
                variant="mint"
                onClick={() => {
                  setModalErr('');
                  setDecisionTarget(row);
                  setDecisionType('APPROVED');
                }}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  setModalErr('');
                  setDecisionTarget(row);
                  setDecisionType('DECLINED');
                }}
              >
                Decline
              </Button>
            </>
          )}
          {isCashier && row.status === 'APPROVED' && (
            <Button size="sm" onClick={() => openPayModal(row)}>
              Collect revival
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Revival Queue</h1>
        <p className="text-sm text-black/70">Underwriters approve/decline revivals; Cashiers collect recalculated revival payments.</p>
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
              { value: 'PENDING', label: 'Pending' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'DECLINED', label: 'Declined' },
              { value: 'COMPLETED', label: 'Completed' },
            ]}
          />
        </div>

        {isLoading ? (
          <Skeleton className="h-48" />
        ) : isError ? (
          <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">{error?.message || 'Failed to load revivals.'}</span>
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

      <Modal
        open={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        title={`${decisionType === 'APPROVED' ? 'Approve' : 'Decline'} Revival (${decisionTarget?.policyNumber || ''})`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDecisionTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={decisionType === 'APPROVED' ? 'mint' : 'danger'}
              loading={decideMut.isPending}
              onClick={() => decideMut.mutate()}
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {modalErr && <p className="text-xs font-bold text-[#D62828]">{modalErr}</p>}
          {decisionTarget?.healthDeclarationRequired && (
            <div className="rounded-[16px] nb-border bg-[#EEF3FF] p-3 text-sm">
              <div className="font-bold">Health Declaration</div>
              <p className="mt-1">{decisionTarget.healthDeclaration || 'None provided'}</p>
            </div>
          )}
          <TextArea
            label={decisionType === 'DECLINED' ? 'Reason (required)' : 'Note (optional)'}
            value={decisionReason}
            onChange={(e) => setDecisionReason(e.target.value)}
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Collect Revival Payment (${payTarget?.policyNumber || ''})`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayTarget(null)}>
              Cancel
            </Button>
            <Button loading={payMut.isPending} onClick={() => payMut.mutate()}>
              Record revival payment
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalErr && <p className="text-xs font-bold text-[#D62828]">{modalErr}</p>}
          <p className="text-sm text-black/75">
            Recalculated amount for today: <span className="font-bold">{formatINR(payAmount)}</span>
          </p>
          <MoneyField label="Amount" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
          <Select
            label="Payment method"
            value={payMethod}
            onChange={(e) => setPayMethod(e.target.value)}
            options={[
              { value: 'UPI', label: 'UPI' },
              { value: 'NET_BANKING', label: 'Net Banking' },
              { value: 'CHEQUE', label: 'Cheque' },
              { value: 'CASH', label: 'Cash' },
            ]}
          />
          {payMethod !== 'CASH' && (
            <TextField
              label="Reference number"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="UTR / Cheque #"
            />
          )}
        </div>
      </Modal>
    </div>
  );
}
