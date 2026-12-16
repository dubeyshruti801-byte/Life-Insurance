'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, MoneyField, Select, Skeleton, TextField, useToast } from '@/components/ui';

export default function AdminPlanDetailPage() {
  const { id } = useParams();
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);
  const [rates, setRates] = useState([]);
  const [errMsg, setErrMsg] = useState('');

  const { data, isLoading } = useQuery({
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
    mutationFn: () => apiFetch(`/plans/${id}`, { method: 'PUT', body: form }),
    onSuccess: () => {
      push('Plan details saved.', 'mint');
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err) => setErrMsg(err.message || 'Could not save plan.'),
  });

  const saveRatesMut = useMutation({
    mutationFn: () => apiFetch(`/plans/${id}/rates`, { method: 'PUT', body: { rates } }),
    onSuccess: () => {
      push('Age-band rates saved.', 'mint');
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err) => setErrMsg(err.message || 'Could not save rates.'),
  });

  if (isLoading || !form) return <Skeleton className="h-64" />;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold">{data.name} ({data.code})</h1>
      {errMsg && <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{errMsg}</div>}

      <Card title="Plan Parameters">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <TextField label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Select
            label="Plan Type"
            value={form.planType}
            onChange={(e) => setForm({ ...form, planType: e.target.value })}
            options={[{ value: 'ENDOWMENT', label: 'Endowment' }, { value: 'TERM', label: 'Term' }]}
          />
          <TextField label="Min Entry Age" type="number" value={form.minEntryAge} onChange={(e) => setForm({ ...form, minEntryAge: e.target.value })} />
          <TextField label="Max Entry Age" type="number" value={form.maxEntryAge} onChange={(e) => setForm({ ...form, maxEntryAge: e.target.value })} />
          <TextField label="Max Maturity Age" type="number" value={form.maxMaturityAge} onChange={(e) => setForm({ ...form, maxMaturityAge: e.target.value })} />
          <TextField label="Min Term" type="number" value={form.minTerm} onChange={(e) => setForm({ ...form, minTerm: e.target.value })} />
          <TextField label="Max Term" type="number" value={form.maxTerm} onChange={(e) => setForm({ ...form, maxTerm: e.target.value })} />
          <MoneyField label="Bonus / 1000" value={form.bonusRatePer1000} onChange={(e) => setForm({ ...form, bonusRatePer1000: e.target.value })} />
          <MoneyField label="Min Sum Assured" value={form.minSumAssured} onChange={(e) => setForm({ ...form, minSumAssured: e.target.value })} />
          <MoneyField label="Max Sum Assured" value={form.maxSumAssured} onChange={(e) => setForm({ ...form, maxSumAssured: e.target.value })} />
          <TextField label="Sum Assured Step" type="number" value={form.sumAssuredStep} onChange={(e) => setForm({ ...form, sumAssuredStep: e.target.value })} />
          <TextField label="Grace Days (Non-Monthly)" type="number" value={form.graceDays} onChange={(e) => setForm({ ...form, graceDays: e.target.value })} />
          <TextField label="Grace Days (Monthly)" type="number" value={form.graceDaysMonthly} onChange={(e) => setForm({ ...form, graceDaysMonthly: e.target.value })} />
        </div>
        <Button onClick={() => { setErrMsg(''); savePlanMut.mutate(); }} loading={savePlanMut.isPending}>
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
