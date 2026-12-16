'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../../../layout';
import { formatDate, formatINR } from '@/lib/format';
import {
  Button,
  Card,
  EmptyState,
  MoneyField,
  Select,
  Skeleton,
  StatCard,
  StatusChip,
  TextField,
  useToast,
} from '@/components/ui';

export default function PolicyLoanPage() {
  const { id } = useParams();
  const { user } = usePortalUser();
  const { push } = useToast();
  const queryClient = useQueryClient();

  const [loanAmount, setLoanAmount] = useState('');
  const [repayAmount, setRepayAmount] = useState('');
  const [repayMethod, setRepayMethod] = useState('UPI');
  const [repayRef, setRepayRef] = useState('');
  const [formErr, setFormErr] = useState('');

  const { data: elig, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['loans', 'eligibility', id],
    queryFn: () => apiFetch(`/loans/eligibility/${id}`),
  });

  const { data: openLoan } = useQuery({
    queryKey: ['loans', 'detail', elig?.openLoanId],
    enabled: Boolean(elig?.openLoanId),
    queryFn: () => apiFetch(`/loans/${elig.openLoanId}`),
  });

  const { data: loanHistoryData } = useQuery({
    queryKey: ['loans', 'policy', id],
    queryFn: () => apiFetch(`/loans?policyId=${id}`),
  });

  const invalidateLoanQueries = () => {
    for (const key of [['loans'], ['claimsOfficer'], ['policies'], ['dashboard'], ['reports']]) {
      queryClient.invalidateQueries({ queryKey: key });
    }
  };

  const requestMut = useMutation({
    mutationFn: () =>
      apiFetch('/loans', {
        method: 'POST',
        body: { policyId: Number(id), amount: Number(loanAmount) },
      }),
    onSuccess: () => {
      push('Loan request submitted.', 'mint');
      setLoanAmount('');
      invalidateLoanQueries();
    },
    onError: (err) => setFormErr(err.message || 'Could not request loan.'),
  });

  const repayMut = useMutation({
    mutationFn: () =>
      apiFetch(`/loans/${elig.openLoanId}/repayments`, {
        method: 'POST',
        body: {
          amount: Number(repayAmount),
          paymentMethod: repayMethod,
          referenceNumber: repayMethod === 'CASH' ? null : repayRef,
        },
      }),
    onSuccess: () => {
      push('Loan repayment recorded.', 'mint');
      setRepayAmount('');
      setRepayRef('');
      invalidateLoanQueries();
    },
    onError: (err) => setFormErr(err.message || 'Repayment failed.'),
  });

  if (isLoading) return <Skeleton className="h-64" />;
  if (isError) {
    const is501 = error?.status === 501;
    return (
      <EmptyState
        title={is501 ? 'Loan service unavailable' : 'Loan details unavailable'}
        description={
          is501
            ? 'Policy loan service is currently unavailable.'
            : error?.message || 'Unable to check loan eligibility.'
        }
        action={!is501 ? <Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button> : undefined}
      />
    );
  }

  const loanHistory = (loanHistoryData?.items || []).filter((l) => l.id !== elig?.openLoanId);

  const isCustomer = user?.role === 'CUSTOMER';
  const canRepay = ['CUSTOMER', 'CASHIER'].includes(user?.role);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Surrender Value" value={elig.surrenderValue} isMoney />
        <StatCard label="Max Loan (80%)" value={elig.maxLoan} isMoney tone="lilac" />
        <StatCard label="Eligibility" value={elig.eligible ? 'Eligible' : 'Not Eligible'} tone={elig.eligible ? 'mint' : 'marigold'} hint={elig.reason} />
      </div>

      {isCustomer && elig.eligible && !elig.openLoanId && (
        <Card title="Request Policy Loan" subtitle="BR-13: Up to 80% of surrender value at 10% p.a. simple interest">
          <div className="space-y-4 max-w-md">
            {formErr && <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{formErr}</div>}
            <MoneyField
              label={`Requested amount (max ${formatINR(elig.maxLoan)})`}
              value={loanAmount}
              onChange={(e) => setLoanAmount(e.target.value)}
            />
            <Button
              onClick={() => {
                setFormErr('');
                requestMut.mutate();
              }}
              loading={requestMut.isPending}
              disabled={!loanAmount || Number(loanAmount) <= 0}
            >
              Request loan
            </Button>
          </div>
        </Card>
      )}

      {openLoan && (
        <Card title={`Open Loan #${openLoan.id}`} action={<StatusChip status={openLoan.status} />}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
            <StatCard label="Principal Outstanding" value={openLoan.principalOutstanding} isMoney />
            <StatCard label="Interest to Date" value={openLoan.interestOutstanding} isMoney tone="marigold" />
            <StatCard label="Total Outstanding" value={openLoan.totalOutstanding} isMoney tone="coral" />
          </div>

          {canRepay && openLoan.status === 'APPROVED' && (
            <div className="border-t-2 border-black pt-4 space-y-4 max-w-xl mb-6">
              <h3 className="font-display text-lg font-bold">Make Loan Repayment (Interest First)</h3>
              {formErr && <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{formErr}</div>}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <MoneyField label="Amount" value={repayAmount} onChange={(e) => setRepayAmount(e.target.value)} />
                <Select
                  label="Method"
                  value={repayMethod}
                  onChange={(e) => setRepayMethod(e.target.value)}
                  options={[
                    { value: 'UPI', label: 'UPI' },
                    { value: 'NET_BANKING', label: 'Net Banking' },
                    ...(user?.role === 'CASHIER' ? [{ value: 'CASH', label: 'Cash' }] : []),
                  ]}
                />
                {repayMethod !== 'CASH' && (
                  <TextField label="Reference #" value={repayRef} onChange={(e) => setRepayRef(e.target.value)} />
                )}
              </div>
              <Button
                onClick={() => {
                  setFormErr('');
                  repayMut.mutate();
                }}
                loading={repayMut.isPending}
                disabled={!repayAmount || Number(repayAmount) <= 0}
              >
                Record repayment
              </Button>
            </div>
          )}

          {openLoan.transactions?.length > 0 && (
            <div>
              <h3 className="font-display text-base font-bold mb-2">Loan Ledger</h3>
              <div className="divide-y-2 divide-black/10 text-sm">
                {openLoan.transactions.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between py-2.5 gap-2">
                    <div>
                      <span className="font-bold">{t.type}</span>
                      <span className="ml-2 text-black/65">{formatDate(t.txnDate)}</span>
                      {t.referenceNumber && <span className="ml-2 text-xs text-black/60">({t.referenceNumber})</span>}
                    </div>
                    <div className="font-bold tabular-money">
                      {formatINR(t.amount)}{' '}
                      <span className="text-xs font-normal text-black/65">
                        (P: {formatINR(t.principalPart)}, I: {formatINR(t.interestPart)})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {loanHistory.length > 0 && (
        <Card title="Previous Policy Loans">
          <div className="space-y-2.5">
            {loanHistory.map((l) => (
              <div key={l.id} className="rounded-[16px] nb-border bg-white p-3.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <div className="font-bold">Loan #{l.id}</div>
                  <div className="text-xs text-black/65">
                    Requested {formatINR(l.principalRequested)} · Approved {l.principalApproved != null ? formatINR(l.principalApproved) : '—'}
                  </div>
                </div>
                <StatusChip status={l.status} />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
