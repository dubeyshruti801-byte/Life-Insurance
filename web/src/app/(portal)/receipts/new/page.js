'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { formatDate, formatINR } from '@/lib/format';
import {
  Breakdown,
  Button,
  Card,
  MoneyField,
  Select,
  Skeleton,
  StatusChip,
  TextField,
  useToast,
} from '@/components/ui';

function RecordPaymentInner() {
  const router = useRouter();
  const params = useSearchParams();
  const initialPolicyId = params.get('policyId') || '';
  const queryClient = useQueryClient();
  const { push } = useToast();

  const [policyId, setPolicyId] = useState(initialPolicyId);
  const [installmentCount, setInstallmentCount] = useState(1);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});

  // Load due instalments to populate active in-force policy list & due schedule
  const { data: duesData, isLoading: loadingDues, isError: duesErr, error: duesErrObj, refetch: refetchDues } = useQuery({
    queryKey: ['installments', 'for-payment'],
    queryFn: () => apiFetch('/installments?status=DUE&limit=100'),
  });

  const policyOptions = useMemo(() => {
    const map = new Map();
    for (const item of duesData?.items || []) {
      if (item.policyStatus === 'IN_FORCE' && !map.has(String(item.policyId))) {
        map.set(String(item.policyId), {
          value: String(item.policyId),
          label: `${item.policyNumber} — ${item.proposerName} (${item.paymentMode})`,
        });
      }
    }
    return [{ value: '', label: 'Select an IN_FORCE policy...' }, ...map.values()];
  }, [duesData]);

  const policyDues = useMemo(() => {
    if (!policyId) return [];
    return (duesData?.items || []).filter((i) => String(i.policyId) === String(policyId));
  }, [duesData, policyId]);

  const selectedInstallments = useMemo(
    () => policyDues.slice(0, Math.max(1, Number(installmentCount) || 1)),
    [policyDues, installmentCount]
  );

  useEffect(() => {
    if (!selectedInstallments.length) {
      setAmount('');
      return;
    }
    const sum = selectedInstallments.reduce((acc, i) => acc + Number(i.amount), 0);
    setAmount(sum.toFixed(2));
  }, [selectedInstallments]);

  const mutation = useMutation({
    mutationFn: (payload) =>
      apiFetch('/receipts', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: (res) => {
      push(`Receipt ${res.receiptNumber} recorded!`, 'mint');
      for (const key of [['installments'], ['receipts'], ['policies'], ['cashier'], ['agent'], ['customer'], ['dashboard'], ['reports']]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
      router.push(`/receipts/${res.id}`);
    },
    onError: (err) => {
      setError(err.message || 'Could not record payment.');
      setFields(err.fields || {});
    },
  });

  const onSubmit = (e) => {
    e.preventDefault();
    setError('');
    setFields({});
    mutation.mutate({
      policyId: Number(policyId),
      amount: Number(amount),
      paymentMethod,
      referenceNumber: paymentMethod === 'CASH' ? null : referenceNumber,
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Record Renewal Payment</h1>
        <p className="text-sm text-black/70">BR-07: Only whole instalments can be paid, oldest due first (max 12 months ahead).</p>
      </div>

      <Card>
        {loadingDues ? (
          <Skeleton className="h-48" />
        ) : duesErr ? (
          <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">{duesErrObj?.message || 'Could not load due instalments.'}</span>
            <Button size="sm" variant="secondary" onClick={() => refetchDues()}>Retry</Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            {error && (
              <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{error}</div>
            )}

            <Select
              label="Policy"
              name="policyId"
              required
              value={policyId}
              onChange={(e) => {
                setPolicyId(e.target.value);
                setInstallmentCount(1);
              }}
              options={policyOptions}
              error={fields.policyId}
            />

            {policyDues.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Number of instalments"
                  value={String(installmentCount)}
                  onChange={(e) => setInstallmentCount(Number(e.target.value))}
                  options={Array.from({ length: Math.min(12, policyDues.length) }, (_, idx) => ({
                    value: String(idx + 1),
                    label: `${idx + 1} instalment${idx > 0 ? 's' : ''}`,
                  }))}
                />
                <MoneyField
                  label="Amount"
                  name="amount"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  error={fields.amount}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Payment method"
                name="paymentMethod"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                options={[
                  { value: 'UPI', label: 'UPI' },
                  { value: 'NET_BANKING', label: 'Net Banking' },
                  { value: 'CHEQUE', label: 'Cheque' },
                  { value: 'CASH', label: 'Cash' },
                ]}
              />
              {paymentMethod !== 'CASH' && (
                <TextField
                  label="Reference number"
                  name="referenceNumber"
                  required
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="UTR / Cheque #"
                  error={fields.referenceNumber}
                />
              )}
            </div>

            {selectedInstallments.length > 0 && (
              <Breakdown
                title={`Instalments to be settled (${selectedInstallments.length})`}
                steps={selectedInstallments.map((inst) => ({
                  label: `Instalment #${inst.installmentNumber} — due ${formatDate(inst.dueDate)}`,
                  rule: inst.lapseRisk !== 'NONE' ? `Status: ${inst.lapseRisk.replaceAll('_', ' ')}` : 'On schedule',
                  value: inst.amount,
                }))}
                totalLabel="Total payable"
                totalAmount={Number(amount || 0)}
              />
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button type="submit" loading={mutation.isPending} disabled={!policyId || !amount}>
                Record payment
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

export default function RecordPaymentPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64" />}>
      <RecordPaymentInner />
    </Suspense>
  );
}
