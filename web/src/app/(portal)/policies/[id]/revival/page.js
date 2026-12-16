'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../../../layout';
import { formatDate, formatINR } from '@/lib/format';
import {
  Breakdown,
  Button,
  Card,
  EmptyState,
  Skeleton,
  StatusChip,
  TextArea,
  useToast,
} from '@/components/ui';

export default function PolicyRevivalPage() {
  const { id } = useParams();
  const { user } = usePortalUser();
  const { push } = useToast();
  const queryClient = useQueryClient();

  const [healthDeclaration, setHealthDeclaration] = useState('');
  const [healthAccepted, setHealthAccepted] = useState(false);
  const [formErr, setFormErr] = useState('');

  const { data: quote, isLoading: loadingQuote, isError: quoteErr, error: quoteError } = useQuery({
    queryKey: ['revivals', 'quote', id],
    queryFn: () => apiFetch(`/revivals/quote/${id}`),
  });

  const { data: listData, isLoading: loadingList } = useQuery({
    queryKey: ['revivals', 'policy', id],
    queryFn: () => apiFetch(`/revivals?policyId=${id}`),
  });

  const createMut = useMutation({
    mutationFn: () =>
      apiFetch('/revivals', {
        method: 'POST',
        body: {
          policyId: Number(id),
          healthDeclaration: quote?.healthDeclarationRequired ? healthDeclaration : null,
          healthDeclarationAccepted: quote?.healthDeclarationRequired ? healthAccepted : true,
        },
      }),
    onSuccess: () => {
      push('Revival request submitted to Underwriter.', 'mint');
      for (const key of [['revivals'], ['uw'], ['policies'], ['customer'], ['dashboard']]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
    onError: (err) => setFormErr(err.message || 'Could not submit revival request.'),
  });

  const requests = listData?.items || [];
  const openRequest = requests.find((r) => ['PENDING', 'APPROVED'].includes(r.status));
  const canRequest = ['AGENT', 'CUSTOMER'].includes(user?.role);

  return (
    <div className="space-y-6">
      {loadingQuote ? (
        <Skeleton className="h-52" />
      ) : quoteErr ? (
        <EmptyState
          title="Revival quote unavailable"
          description={quoteError?.message || 'Only LAPSED policies within 2 years can be revived.'}
        />
      ) : (
        <Card title="Revival Quote" subtitle={`Calculated as of ${formatDate(quote.businessDate)}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
            <div className="rounded-[18px] nb-border bg-[#EEF3FF] p-4">
              <div className="text-xs font-bold text-black/65">Arrears</div>
              <div className="mt-1 font-display text-xl font-extrabold tabular-money">{formatINR(quote.arrearsAmount)}</div>
            </div>
            <div className="rounded-[18px] nb-border bg-[#EEF3FF] p-4">
              <div className="text-xs font-bold text-black/65">Interest (9% p.a.)</div>
              <div className="mt-1 font-display text-xl font-extrabold tabular-money">{formatINR(quote.interestAmount)}</div>
            </div>
            <div className="rounded-[18px] nb-border bg-[#FFC229] p-4">
              <div className="text-xs font-bold text-black/75">Total Payable</div>
              <div className="mt-1 font-display text-xl font-extrabold tabular-money">{formatINR(quote.totalAmount)}</div>
            </div>
            <div className="rounded-[18px] nb-border bg-white p-4">
              <div className="text-xs font-bold text-black/65">Days Elapsed</div>
              <div className="mt-1 font-display text-xl font-extrabold">{quote.daysElapsed} days</div>
            </div>
          </div>

          <Breakdown
            title="Show revival calculation (BR-09)"
            steps={[
              { label: 'Unpaid arrears sum', rule: 'BR-09: All overdue instalments', value: quote.arrearsAmount },
              {
                label: 'Simple interest at 9% p.a.',
                rule: `BR-09: Each unpaid instalment × 9% × days / 365 (${quote.daysElapsed} days from oldest due)`,
                value: quote.interestAmount,
              },
              {
                label: 'Health declaration required (> 180 days)',
                rule: 'BR-09',
                value: quote.healthDeclarationRequired ? 'Yes' : 'No',
                isMoney: false,
              },
            ]}
            totalLabel="Total revival amount"
            totalAmount={quote.totalAmount}
          />

          {canRequest && !openRequest && (
            <div className="mt-5 space-y-4 border-t-2 border-black pt-4">
              {formErr && (
                <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{formErr}</div>
              )}
              {quote.healthDeclarationRequired && (
                <div className="space-y-3 rounded-[18px] nb-border bg-[#FFC229]/25 p-4">
                  <div className="text-sm font-bold">Health Declaration Required (&gt; 180 days lapsed)</div>
                  <TextArea
                    label="Declaration statement"
                    value={healthDeclaration}
                    onChange={(e) => setHealthDeclaration(e.target.value)}
                    placeholder="I declare that the life assured is in good health and has had no major illness or hospitalization since lapse..."
                  />
                  <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={healthAccepted}
                      onChange={(e) => setHealthAccepted(e.target.checked)}
                      className="h-4 w-4 accent-black"
                    />
                    <span>I confirm this health declaration is true and accurate.</span>
                  </label>
                </div>
              )}
              <Button
                onClick={() => {
                  setFormErr('');
                  createMut.mutate();
                }}
                loading={createMut.isPending}
              >
                Submit revival request
              </Button>
            </div>
          )}
        </Card>
      )}

      <Card title="Revival History">
        {loadingList ? (
          <Skeleton className="h-32" />
        ) : !requests.length ? (
          <EmptyState title="No revival requests" description="No revival requests have been raised for this policy." />
        ) : (
          <div className="space-y-3">
            {requests.map((rr) => (
              <div key={rr.id} className="rounded-[18px] nb-border bg-white p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold">Request #{rr.id} — {formatDate(rr.requestDate)}</div>
                  <div className="text-sm text-black/75">
                    Arrears {formatINR(rr.arrearsAmount)} + Interest {formatINR(rr.interestAmount)} ={' '}
                    <span className="font-bold">{formatINR(rr.totalAmount)}</span>
                  </div>
                  {rr.reason && <div className="text-xs text-black/65 mt-1">Note: {rr.reason}</div>}
                </div>
                <StatusChip status={rr.status} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
