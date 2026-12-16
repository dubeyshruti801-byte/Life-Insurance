'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, EmptyState, MoneyField, Select, Skeleton, StatusChip, TextField, useToast } from '@/components/ui';

export default function AdminPlanDetailPage() {
  const { id } = useParams();
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);
  const [rates, setRates] = useState([]);
  const [errMsg, setErrMsg] = useState('');
  const [fields, setFields] = useState({});

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['plans', id],
    queryFn: () => apiFetch(`/plans/${id}`),
  });

  useEffect(() => {
    if (data) {
      setForm({
        code: data.code,
        name: data.name,
        planType: data.planType,
        minEntryAge: data.minEntryAge,
        maxEntryAge: data.maxEntryAge,
        minTerm: data.minTerm,
        maxTerm: data.maxTerm,
        maxMaturityAge: data.maxMaturityAge,
        minSumAssured: data.minSumAssured,
        maxSumAssured: data.maxSumAssured,
        sumAssuredStep: data.sumAssuredStep,
        bonusRatePer1000: data.bonusRatePer1000,
        graceDays: data.graceDays,
        graceDaysMonthly: data.graceDaysMonthly,
        isActive: data.isActive,
      });
      setRates(data.rates || []);
    }
  }, [data]);

  const savePlanMut = useMutation({
    mutationFn: () =>
      apiFetch(`/plans/${id}`, {
        method: 'PUT',
        body: {
          ...form,
          minEntryAge: Number(form.minEntryAge),
          maxEntryAge: Number(form.maxEntryAge),
          minTerm: Number(form.minTerm),
          maxTerm: Number(form.maxTerm),
          maxMaturityAge: Number(form.maxMaturityAge),
          minSumAssured: Number(form.minSumAssured),
          maxSumAssured: Number(form.maxSumAssured),
          sumAssuredStep: Number(form.sumAssuredStep),
          bonusRatePer1000: Number(form.bonusRatePer1000),
          graceDays: Number(form.graceDays),
          graceDaysMonthly: Number(form.graceDaysMonthly),
        },
      }),
    onSuccess: () => {
      push('Plan details saved.', 'mint');
      setFields({});
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err) => {
      setErrMsg(err.message || 'Could not save plan.');
      setFields(err.fields || {});
    },
  });

  const saveRatesMut = useMutation({
    mutationFn: () =>
      apiFetch(`/plans/${id}/rates`, {
        method: 'PUT',
        body: {
          rates: rates.map((r) => ({
            minAge: Number(r.minAge),
            maxAge: Number(r.maxAge),
            ratePer1000: Number(r.ratePer1000),
          })),
        },
      }),
    onSuccess: () => {
      push('Age-band rates saved.', 'mint');
      setFields({});
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err) => {
      setErrMsg(err.message || 'Could not save rates.');
      setFields(err.fields || {});
    },
  });

  if (isLoading) return <Skeleton className="h-64" />;
  if (isError || !data) {
    return (
      <EmptyState
        title="Could not load plan"
        description={error?.message || 'Unable to load plan details.'}
        action={
          <div className="flex flex-wrap gap-2 justify-center">
            <Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button>
            <Link href="/admin/plans"><Button size="sm">Back to plans</Button></Link>
          </div>
        }
      />
    );
  }
  if (!form) return <Skeleton className="h-64" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">{data.name} ({data.code})</h1>
          <StatusChip status={data.isActive ? 'IN_FORCE' : 'LAPSED'} label={data.isActive ? 'Active' : 'Inactive'} />
        </div>
        <Link href="/admin/plans">
          <Button size="sm" variant="secondary">
            <ArrowLeft className="h-4 w-4" /> All plans
          </Button>
        </Link>
      </div>
      {errMsg && <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{errMsg}</div>}

      <Card title="Plan Parameters">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <TextField label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} error={fields.code} />
          <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={fields.name} />
          <Select
            label="Plan Type"
            value={form.planType}
            onChange={(e) => setForm({ ...form, planType: e.target.value })}
            options={[{ value: 'ENDOWMENT', label: 'Endowment' }, { value: 'TERM', label: 'Term' }]}
          />
          <TextField label="Min Entry Age" type="number" value={form.minEntryAge} onChange={(e) => setForm({ ...form, minEntryAge: e.target.value })} error={fields.minEntryAge} />
          <TextField label="Max Entry Age" type="number" value={form.maxEntryAge} onChange={(e) => setForm({ ...form, maxEntryAge: e.target.value })} error={fields.maxEntryAge} />
          <TextField label="Max Maturity Age" type="number" value={form.maxMaturityAge} onChange={(e) => setForm({ ...form, maxMaturityAge: e.target.value })} error={fields.maxMaturityAge} />
          <TextField label="Min Term" type="number" value={form.minTerm} onChange={(e) => setForm({ ...form, minTerm: e.target.value })} error={fields.minTerm} />
          <TextField label="Max Term" type="number" value={form.maxTerm} onChange={(e) => setForm({ ...form, maxTerm: e.target.value })} error={fields.maxTerm} />
          <MoneyField label="Bonus / 1000" value={form.bonusRatePer1000} onChange={(e) => setForm({ ...form, bonusRatePer1000: e.target.value })} error={fields.bonusRatePer1000} />
          <MoneyField label="Min Sum Assured" value={form.minSumAssured} onChange={(e) => setForm({ ...form, minSumAssured: e.target.value })} error={fields.minSumAssured} />
          <MoneyField label="Max Sum Assured" value={form.maxSumAssured} onChange={(e) => setForm({ ...form, maxSumAssured: e.target.value })} error={fields.maxSumAssured} />
          <TextField label="Sum Assured Step" type="number" value={form.sumAssuredStep} onChange={(e) => setForm({ ...form, sumAssuredStep: e.target.value })} error={fields.sumAssuredStep} />
          <TextField label="Grace Days (Non-Monthly)" type="number" value={form.graceDays} onChange={(e) => setForm({ ...form, graceDays: e.target.value })} error={fields.graceDays} />
          <TextField label="Grace Days (Monthly)" type="number" value={form.graceDaysMonthly} onChange={(e) => setForm({ ...form, graceDaysMonthly: e.target.value })} error={fields.graceDaysMonthly} />
        </div>
        <Button onClick={() => { setErrMsg(''); setFields({}); savePlanMut.mutate(); }} loading={savePlanMut.isPending}>
          Save plan settings
        </Button>
      </Card>

      <Card
        title="Age-Band Rates (per ₹1,000 Sum Assured)"
        subtitle="Bands must not overlap"
        action={
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setRates([...rates, { minAge: 56, maxAge: 60, ratePer1000: 9.0 }])}
          >
            Add band
          </Button>
        }
      >
        <div className="space-y-3 mb-4">
          {rates.map((r, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <TextField
                label="Min Age"
                type="number"
                value={r.minAge}
                onChange={(e) => {
                  const next = [...rates];
                  next[idx] = { ...next[idx], minAge: Number(e.target.value) };
                  setRates(next);
                }}
              />
              <TextField
                label="Max Age"
                type="number"
                value={r.maxAge}
                onChange={(e) => {
                  const next = [...rates];
                  next[idx] = { ...next[idx], maxAge: Number(e.target.value) };
                  setRates(next);
                }}
              />
              <MoneyField
                label="Rate / 1000"
                value={r.ratePer1000}
                onChange={(e) => {
                  const next = [...rates];
                  next[idx] = { ...next[idx], ratePer1000: Number(e.target.value) };
                  setRates(next);
                }}
              />
              <Button size="sm" variant="danger" onClick={() => setRates(rates.filter((_, i) => i !== idx))}>
                Remove
              </Button>
            </div>
          ))}
        </div>
        <Button onClick={() => { setErrMsg(''); saveRatesMut.mutate(); }} loading={saveRatesMut.isPending}>
          Save age-band rates
        </Button>
      </Card>
    </div>
  );
}
