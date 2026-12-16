'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import {
  Button,
  Card,
  DateField,
  Select,
  Skeleton,
  TextArea,
  useToast,
} from '@/components/ui';

export function ClaimRegisterForm({ fixedPolicyId = '' }) {
  const router = useRouter();
  const { push } = useToast();
  const queryClient = useQueryClient();

  const [policyId, setPolicyId] = useState(fixedPolicyId ? String(fixedPolicyId) : '');
  const [dateOfDeath, setDateOfDeath] = useState('');
  const [causeCategory, setCauseCategory] = useState('NATURAL');
  const [causeOfDeath, setCauseOfDeath] = useState('');
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});

  const { data: policiesData, isLoading: loadingPolicies, isError: policiesErr, refetch: refetchPolicies } = useQuery({
    queryKey: ['policies', 'claim-picker'],
    enabled: !fixedPolicyId,
    queryFn: () => apiFetch('/policies?limit=100'),
  });

  const claimablePolicies = (policiesData?.items || []).filter(
    (p) => !['SURRENDERED', 'FORECLOSED', 'MATURED', 'DEATHCLAIMED'].includes(p.status)
  );

  const { data: docsData } = useQuery({
    queryKey: ['claims', 'documents', causeCategory],
    queryFn: () => apiFetch(`/claims/documents?causeCategory=${causeCategory}`),
  });

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch('/claims', {
        method: 'POST',
        body: {
          policyId: Number(policyId),
          dateOfDeath,
          causeCategory,
          causeOfDeath,
        },
      }),
    onSuccess: (res) => {
      push(`Death claim ${res.claimNumber} registered.`, 'mint');
      for (const key of [['claims'], ['claimsOfficer'], ['policies'], ['agent'], ['dashboard'], ['reports']]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
      router.push(`/claims/${res.id}`);
    },
    onError: (err) => {
      setError(err.message || 'Could not register death claim.');
      setFields(err.fields || {});
    },
  });

  const onSubmit = (e) => {
    e.preventDefault();
    setError('');
    setFields({});
    mutation.mutate();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card title="Register Death Claim" subtitle="On behalf of the nominee(s)" className="lg:col-span-2">
        <form onSubmit={onSubmit} className="space-y-4">
          {error && (
            <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{error}</div>
          )}

          {!fixedPolicyId && (
            loadingPolicies ? (
              <Skeleton className="h-14" />
            ) : policiesErr ? (
              <div className="rounded-[16px] nb-border bg-[#FF5C5C]/20 p-3 flex items-center justify-between gap-2 text-sm font-semibold">
                <span>Could not load eligible policies.</span>
                <Button size="sm" variant="secondary" onClick={() => refetchPolicies()}>Retry</Button>
              </div>
            ) : (
              <Select
                label="Policy"
                name="policyId"
                required
                value={policyId}
                onChange={(e) => setPolicyId(e.target.value)}
                options={[
                  { value: '', label: 'Select policy...' },
                  ...claimablePolicies.map((p) => ({
                    value: String(p.id),
                    label: `${p.policyNumber} — ${p.proposerName} (${p.status})`,
                  })),
                ]}
                error={fields.policyId}
              />
            )
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DateField
              label="Date of death"
              name="dateOfDeath"
              required
              value={dateOfDeath}
              onChange={(e) => setDateOfDeath(e.target.value)}
              error={fields.dateOfDeath}
            />
            <Select
              label="Cause category"
              name="causeCategory"
              value={causeCategory}
              onChange={(e) => setCauseCategory(e.target.value)}
              options={[
                { value: 'NATURAL', label: 'Natural' },
                { value: 'ILLNESS', label: 'Illness' },
                { value: 'ACCIDENT', label: 'Accident' },
                { value: 'SUICIDE', label: 'Suicide' },
                { value: 'OTHER', label: 'Other' },
              ]}
              error={fields.causeCategory}
            />
          </div>

          <TextArea
            label="Cause of death details"
            name="causeOfDeath"
            required
            value={causeOfDeath}
            onChange={(e) => setCauseOfDeath(e.target.value)}
            placeholder="Medical or incident summary..."
            error={fields.causeOfDeath}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" loading={mutation.isPending}>
              Register claim
            </Button>
          </div>
        </form>
      </Card>

      <Card title="Required Documents" tone="paper">
        <p className="text-xs font-semibold text-black/70 mb-3">
          Checklist for <span className="font-bold">{causeCategory}</span> claims:
        </p>
        <ul className="space-y-2 text-sm">
          {(docsData?.documents || []).map((doc) => (
            <li key={doc} className="rounded-[14px] nb-border bg-white px-3 py-2 font-medium">
              {doc}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
