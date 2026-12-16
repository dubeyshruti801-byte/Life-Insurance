'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { formatINR } from '@/lib/format';
import { Button, Card, Modal, MoneyField, Select, Skeleton, StatusChip, TextField, useToast } from '@/components/ui';

export default function AdminPlansPage() {
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    planType: 'ENDOWMENT',
    minEntryAge: 18,
    maxEntryAge: 55,
    minTerm: 5,
    maxTerm: 30,
    maxMaturityAge: 75,
    minSumAssured: 100000,
    maxSumAssured: 10000000,
    sumAssuredStep: 50000,
    bonusRatePer1000: 45,
    graceDays: 30,
    graceDaysMonthly: 15,
  });
  const [errMsg, setErrMsg] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['plans'],
    queryFn: () => apiFetch('/plans'),
  });

  const createMut = useMutation({
    mutationFn: () => apiFetch('/plans', { method: 'POST', body: form }),
    onSuccess: () => {
      push('Plan created.', 'mint');
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err) => setErrMsg(err.message || 'Could not create plan.'),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, isActive }) => apiFetch(`/plans/${id}/status`, { method: 'PATCH', body: { isActive } }),
    onSuccess: () => {
      push('Plan status updated.', 'mint');
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Insurance Plans</h1>
        <Button onClick={() => setOpen(true)}>Create plan</Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-56" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(data?.items || []).map((p) => (
            <Card
              key={p.id}
              title={p.name}
              subtitle={`${p.code} · ${p.planType}`}
              action={<StatusChip status={p.isActive ? 'IN_FORCE' : 'LAPSED'} label={p.isActive ? 'Active' : 'Inactive'} />}
            >
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm mb-4">
                <div><dt className="text-black/65">Entry Age</dt><dd className="font-bold">{p.minEntryAge}–{p.maxEntryAge} yrs</dd></div>
                <div><dt className="text-black/65">Term</dt><dd className="font-bold">{p.minTerm}–{p.maxTerm} yrs (max mat {p.maxMaturityAge})</dd></div>
                <div><dt className="text-black/65">Sum Assured</dt><dd className="font-bold tabular-money">{formatINR(p.minSumAssured)} – {formatINR(p.maxSumAssured)}</dd></div>
                <div><dt className="text-black/65">Bonus / 1000</dt><dd className="font-bold tabular-money">{formatINR(p.bonusRatePer1000)}</dd></div>
              </dl>
              <div className="flex flex-wrap gap-2">
                <Link href={`/admin/plans/${p.id}`}>
                  <Button size="sm">Edit & Rates</Button>
                </Link>
                <Button size="sm" variant="secondary" onClick={() => statusMut.mutate({ id: p.id, isActive: !p.isActive })}>
                  {p.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create Plan"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button loading={createMut.isPending} onClick={() => { setErrMsg(''); createMut.mutate(); }}>Create</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {errMsg && <p className="sm:col-span-2 text-xs font-bold text-[#D62828]">{errMsg}</p>}
          <TextField label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Select
            label="Plan Type"
            value={form.planType}
            onChange={(e) => setForm({ ...form, planType: e.target.value })}
            options={[{ value: 'ENDOWMENT', label: 'Endowment' }, { value: 'TERM', label: 'Term' }]}
          />
          <MoneyField label="Bonus / 1000" value={form.bonusRatePer1000} onChange={(e) => setForm({ ...form, bonusRatePer1000: e.target.value })} />
          <TextField label="Min Entry Age" type="number" value={form.minEntryAge} onChange={(e) => setForm({ ...form, minEntryAge: e.target.value })} />
          <TextField label="Max Entry Age" type="number" value={form.maxEntryAge} onChange={(e) => setForm({ ...form, maxEntryAge: e.target.value })} />
          <TextField label="Min Term" type="number" value={form.minTerm} onChange={(e) => setForm({ ...form, minTerm: e.target.value })} />
          <TextField label="Max Term" type="number" value={form.maxTerm} onChange={(e) => setForm({ ...form, maxTerm: e.target.value })} />
          <MoneyField label="Min Sum Assured" value={form.minSumAssured} onChange={(e) => setForm({ ...form, minSumAssured: e.target.value })} />
          <MoneyField label="Max Sum Assured" value={form.maxSumAssured} onChange={(e) => setForm({ ...form, maxSumAssured: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}
