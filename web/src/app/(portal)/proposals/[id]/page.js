'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../../layout';
import { formatDate, formatINR } from '@/lib/format';
import {
  Breakdown,
  Button,
  Card,
  EmptyState,
  MoneyField,
  Select,
  Skeleton,
  StatusChip,
  Stepper,
  TextArea,
  TextField,
  useToast,
} from '@/components/ui';

export default function ProposalDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = usePortalUser();
  const { push } = useToast();
  const queryClient = useQueryClient();

  const [declineReason, setDeclineReason] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('UPI');
  const [payRef, setPayRef] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [fields, setFields] = useState({});

  const { data: prop, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['proposals', id],
    queryFn: () => apiFetch(`/proposals/${id}`),
  });

  useEffect(() => {
    if (prop?.installmentPremium && payAmount === '') {
      setPayAmount(String(prop.installmentPremium));
    }
  }, [prop?.installmentPremium, payAmount]);

  const invalidateProposalQueues = () => {
    for (const key of [['proposals'], ['uw'], ['cashier'], ['agent'], ['policies'], ['installments'], ['dashboard'], ['reports']]) {
      queryClient.invalidateQueries({ queryKey: key });
    }
  };

  const decideMut = useMutation({
    mutationFn: (decision) =>
      apiFetch(`/proposals/${id}/decision`, {
        method: 'PATCH',
        body: { decision, declineReason },
      }),
    onSuccess: (res) => {
      push(`Proposal ${res.status.toLowerCase()}.`, 'mint');
      setFields({});
      invalidateProposalQueues();
    },
    onError: (err) => {
      setErrMsg(err.message || 'Decision failed.');
      setFields(err.fields || {});
    },
  });

  const receiptMut = useMutation({
    mutationFn: () =>
      apiFetch(`/proposals/${id}/firstReceipt`, {
        method: 'POST',
        body: {
          amount: Number(payAmount),
          paymentMethod: payMethod,
          referenceNumber: payMethod === 'CASH' ? null : payRef,
        },
      }),
    onSuccess: (res) => {
      push(`First receipt ${res.receiptNumber} recorded!`, 'mint');
      setFields({});
      invalidateProposalQueues();
    },
    onError: (err) => {
      setErrMsg(err.message || 'First receipt failed.');
      setFields(err.fields || {});
    },
  });

  const issueMut = useMutation({
    mutationFn: () => apiFetch(`/proposals/${id}/issue`, { method: 'POST' }),
    onSuccess: (pol) => {
      push(`Policy ${pol.policyNumber} issued!`, 'mint');
      invalidateProposalQueues();
      router.push(`/policies/${pol.id}/overview`);
    },
    onError: (err) => setErrMsg(err.message || 'Issue failed.'),
  });

  if (isLoading) return <Skeleton className="h-64" />;
  if (isError || !prop) {
    return (
      <EmptyState
        title="Proposal unavailable"
        description={error?.message || 'Unable to load proposal details.'}
        action={<Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button>}
      />
    );
  }

  const stepIndex =
    prop.status === 'PENDING'
      ? 0
      : prop.status === 'DECLINED'
      ? 1
      : prop.status === 'APPROVED' && !prop.firstReceipt
      ? 1
      : prop.status === 'APPROVED'
      ? 2
      : 3;

  const isUW = user?.role === 'UNDERWRITER';
  const isCashier = user?.role === 'CASHIER';
  const q = prop.premiumBreakdown || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">{prop.proposalNumber}</h1>
          <p className="text-sm text-black/70">{prop.proposerName} · {prop.planName}</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusChip status={prop.status} />
          {prop.policyId && (
            <Link href={`/policies/${prop.policyId}/overview`}>
              <Button size="sm" variant="mint">Open Policy {prop.policyNumber}</Button>
            </Link>
          )}
        </div>
      </div>

      <Stepper
        steps={['Submitted', prop.status === 'DECLINED' ? 'UW Declined' : 'UW Approved', 'First Receipt', 'Policy Issued']}
        currentStep={stepIndex}
      />

      {prop.status === 'PENDING' && (
        <div className="rounded-[18px] nb-border bg-[#FFC229]/35 px-4 py-3 text-sm font-semibold">
          Next Step: Waiting for <strong>Underwriter</strong> to approve or decline this proposal.
        </div>
      )}
      {prop.status === 'APPROVED' && !prop.firstReceipt && (
        <div className="rounded-[18px] nb-border bg-[#BBA6FF]/35 px-4 py-3 text-sm font-semibold">
          Next Step: Approved by Underwriter — waiting for <strong>Cashier</strong> to collect the First Premium Receipt.
        </div>
      )}
      {prop.status === 'APPROVED' && prop.firstReceipt && (
        <div className="rounded-[18px] nb-border bg-[#2EE6A6]/35 px-4 py-3 text-sm font-semibold">
          Next Step: First Receipt ({prop.firstReceipt.receiptNumber}) collected — <strong>Underwriter</strong> can now issue the policy.
        </div>
      )}

      {prop.status === 'DECLINED' && (
        <div className="rounded-[18px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">
          Declined by Underwriter{prop.declineReason ? `: ${prop.declineReason}` : '.'}
        </div>
      )}

      {errMsg && <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{errMsg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Proposer & Plan">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div><dt className="text-black/65">Proposer</dt><dd className="font-bold">{prop.proposerName}</dd></div>
            <div><dt className="text-black/65">Mobile</dt><dd className="font-bold">{prop.proposerMobile}</dd></div>
            <div><dt className="text-black/65">Sum Assured</dt><dd className="font-bold tabular-money">{formatINR(prop.sumAssured)}</dd></div>
            <div><dt className="text-black/65">Term / Mode</dt><dd className="font-bold">{prop.termYears} yrs · {prop.paymentMode}</dd></div>
            <div><dt className="text-black/65">Annual Premium</dt><dd className="font-bold tabular-money">{formatINR(prop.annualPremium)}</dd></div>
            <div><dt className="text-black/65">Instalment</dt><dd className="font-bold tabular-money">{formatINR(prop.installmentPremium)}</dd></div>
          </dl>

          <div className="mt-4">
            <Breakdown
              title="Show quote breakdown"
              steps={[
                { label: 'Base premium', rule: 'BR-02', value: q.basePremium ?? prop.annualPremium },
                { label: 'Term adjustment', rule: 'BR-02', value: q.termAdjustment ?? 0 },
                { label: 'High SA rebate', rule: 'BR-03', value: -(q.rebate ?? 0) },
                { label: 'Tobacco loading', rule: 'BR-04', value: q.tobaccoExtra ?? 0 },
              ]}
              totalLabel="Instalment Premium"
              totalAmount={prop.installmentPremium}
            />
          </div>
        </Card>

        <Card title="Nominees">
          <div className="space-y-2.5 text-sm">
            {(prop.nominees || []).map((n) => (
              <div key={n.id} className="rounded-[14px] nb-border bg-white p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold break-words">{n.fullName} ({n.relation})</div>
                  <div className="text-xs text-black/65 break-words">DOB {formatDate(n.dateOfBirth)}{n.appointeeName ? ` · Appointee: ${n.appointeeName}` : ''}</div>
                </div>
                <span className="font-bold shrink-0">{n.sharePercent}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {isUW && prop.status === 'PENDING' && (
        <Card title="Underwriter Decision">
          <div className="space-y-4 max-w-lg">
            <TextArea label="Decline reason (required if declining)" value={declineReason} onChange={(e) => setDeclineReason(e.target.value)} error={fields.declineReason} />
            <div className="flex flex-wrap gap-3">
              <Button variant="mint" loading={decideMut.isPending} onClick={() => { setErrMsg(''); decideMut.mutate('APPROVED'); }}>
                Approve proposal
              </Button>
              <Button variant="danger" loading={decideMut.isPending} onClick={() => { setErrMsg(''); decideMut.mutate('DECLINED'); }}>
                Decline proposal
              </Button>
            </div>
          </div>
        </Card>
      )}

      {isCashier && prop.status === 'APPROVED' && !prop.firstReceipt && (
        <Card title="Record First Premium Receipt">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mb-4">
            <MoneyField
              label="Amount"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              error={fields.amount}
            />
            <Select
              label="Method"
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
              <TextField label="Reference #" value={payRef} onChange={(e) => setPayRef(e.target.value)} error={fields.referenceNumber} />
            )}
          </div>
          <Button
            loading={receiptMut.isPending}
            disabled={!payAmount || Number(payAmount) <= 0}
            onClick={() => {
              setErrMsg('');
              setFields({});
              receiptMut.mutate();
            }}
          >
            Record first receipt
          </Button>
        </Card>
      )}

      {prop.firstReceipt && (
        <Card title="First Premium Receipt" tone="mint">
          <p className="text-sm font-bold">
            {prop.firstReceipt.receiptNumber} · {formatINR(prop.firstReceipt.amount)} via {prop.firstReceipt.paymentMethod} on {formatDate(prop.firstReceipt.receiptDate)}
          </p>
        </Card>
      )}

      {isUW && prop.status === 'APPROVED' && prop.firstReceipt && (
        <Card title="Issue Policy">
          <Button variant="mint" loading={issueMut.isPending} onClick={() => { setErrMsg(''); issueMut.mutate(); }}>
            Issue policy
          </Button>
        </Card>
      )}
    </div>
  );
}
