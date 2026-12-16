'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../../layout';
import { formatDate, formatINR } from '@/lib/format';
import {
  Breakdown,
  Button,
  Card,
  EmptyState,
  Skeleton,
  StatCard,
  StatusChip,
  TextArea,
  useToast,
} from '@/components/ui';

export default function ClaimDetailPage() {
  const { id } = useParams();
  const { user } = usePortalUser();
  const { push } = useToast();
  const queryClient = useQueryClient();

  const [reviewNote, setReviewNote] = useState('');
  const [investigated, setInvestigated] = useState(false);
  const [actionErr, setActionErr] = useState('');
  const [fields, setFields] = useState({});

  const { data: claim, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['claims', id],
    queryFn: () => apiFetch(`/claims/${id}`),
  });

  const decideMut = useMutation({
    mutationFn: (decision) =>
      apiFetch(`/claims/${id}/decision`, {
        method: 'PATCH',
        body: { decision, reviewNote, investigated },
      }),
    onSuccess: (res) => {
      push(`Claim ${res.status.toLowerCase()}.`, 'mint');
      setFields({});
      for (const key of [['claims'], ['claimsOfficer'], ['policies'], ['dashboard'], ['reports']]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
    onError: (err) => {
      setActionErr(err.message || 'Could not update claim.');
      setFields(err.fields || {});
    },
  });

  const nomineeMut = useMutation({
    mutationFn: ({ nomineeId, isDeceased }) =>
      apiFetch(`/claims/nominees/${nomineeId}`, {
        method: 'PATCH',
        body: { isDeceased },
      }),
    onSuccess: () => {
      push('Nominee status updated.', 'mint');
      queryClient.invalidateQueries({ queryKey: ['claims', id] });
    },
    onError: (err) => setActionErr(err.message || 'Could not update nominee.'),
  });

  if (isLoading) return <Skeleton className="h-72" />;
  if (isError || !claim) {
    return (
      <EmptyState
        title="Claim not found"
        description={error?.message || 'Unable to load claim.'}
        action={<Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button>}
      />
    );
  }

  const isCO = user?.role === 'CLAIMS_OFFICER';
  const isRegistered = claim.status === 'REGISTERED';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">{claim.claimNumber}</h1>
          <p className="text-sm text-black/70">
            Policy{' '}
            <Link href={`/policies/${claim.policyId}/overview`} className="font-bold text-[#2B4EFF] hover:underline">
              {claim.policyNumber}
            </Link>{' '}
            · Date of death {formatDate(claim.dateOfDeath)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {claim.isEarlyClaim && <StatusChip status="PENDING" label="Early Claim (<24m)" />}
          <StatusChip status={claim.status} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="State at Death" value={claim.stateAtDeath.replaceAll('_', ' ')} />
        <StatCard label="Gross Benefit" value={claim.grossAmount} isMoney tone="lilac" />
        <StatCard label="Loan Deducted" value={claim.loanDeducted} isMoney tone="marigold" />
        <StatCard label="Net Payable" value={claim.netPayable} isMoney tone="mint" />
      </div>

      <Breakdown
        title="Show claim calculation (BR-14 to BR-16)"
        steps={[
          { label: 'State as of date of death', rule: 'G2 / BR-14', value: claim.stateAtDeath, isMoney: false },
          { label: 'Cause category', rule: 'BR-15 (80% premiums if suicide < 12m)', value: claim.causeCategory, isMoney: false },
          { label: 'Gross claim amount', rule: 'BR-14', value: claim.grossAmount },
          { label: 'Open loan + interest deducted', rule: 'BR-14 / BR-13', value: claim.loanDeducted },
        ]}
        totalLabel="Net payable to nominee(s)"
        totalAmount={claim.netPayable}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Nominees & Payout Split">
          <div className="space-y-3">
            {(claim.nominees || []).map((n) => (
              <div key={n.id} className="rounded-[16px] nb-border bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold break-words">
                    {n.fullName} ({n.relation}) — {n.sharePercent}%
                  </div>
                  <div className="text-xs text-black/65">
                    DOB: {formatDate(n.dateOfBirth)}
                    {n.appointeeName ? ` · Appointee: ${n.appointeeName}` : ''}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <StatusChip status={n.isDeceased ? 'LAPSED' : 'IN_FORCE'} label={n.isDeceased ? 'Deceased' : 'Alive'} />
                  {isCO && isRegistered && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => nomineeMut.mutate({ nomineeId: n.id, isDeceased: !n.isDeceased })}
                    >
                      {n.isDeceased ? 'Mark alive' : 'Mark deceased'}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 border-t-2 border-black pt-4">
            <h3 className="font-display text-base font-bold mb-2">Payout Preview</h3>
            {!claim.payoutPreview?.length ? (
              <p className="text-sm font-semibold text-[#D62828]">
                All nominees are deceased. Approval is blocked for manual legal review (G11).
              </p>
            ) : (
              <div className="space-y-2 text-sm">
                {claim.payoutPreview.map((p, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <span className="font-semibold">
                      {p.payeeName} ({p.sharePercent}%)
                    </span>
                    <span className="font-bold tabular-money">{formatINR(p.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {isCO && isRegistered && (
          <Card title="Claims Officer Decision">
            <div className="space-y-4">
              {actionErr && (
                <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{actionErr}</div>
              )}
              {claim.isEarlyClaim && (
                <label className="flex items-center gap-2 rounded-[16px] nb-border bg-[#FFC229]/30 p-3 text-sm font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={investigated}
                    onChange={(e) => setInvestigated(e.target.checked)}
                    className="h-4 w-4 accent-black"
                  />
                  <span>I have investigated this early claim (&lt; 24 months)</span>
                </label>
              )}
              <TextArea
                label={claim.isEarlyClaim ? 'Review note (20+ chars required for early claim)' : 'Review note / reason'}
                value={reviewNote}
                error={fields.reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
              />
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="mint"
                  disabled={!claim.payable || !claim.payoutPreview?.length}
                  loading={decideMut.isPending}
                  onClick={() => {
                    setActionErr('');
                    decideMut.mutate('APPROVED');
                  }}
                >
                  Approve claim
                </Button>
                <Button
                  variant="danger"
                  loading={decideMut.isPending}
                  onClick={() => {
                    setActionErr('');
                    decideMut.mutate('REJECTED');
                  }}
                >
                  Reject claim
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
