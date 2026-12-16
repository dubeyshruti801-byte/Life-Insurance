'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { formatINR } from '@/lib/format';
import {
  Breakdown,
  Button,
  Card,
  DateField,
  MoneyField,
  Select,
  Stepper,
  TextArea,
  TextField,
  Toggle,
  useToast,
} from '@/components/ui';

function isMinor(dob) {
  if (!dob) return false;
  const b = new Date(`${dob}T00:00:00Z`);
  const now = new Date();
  let age = now.getUTCFullYear() - b.getUTCFullYear();
  if (now.getUTCMonth() < b.getUTCMonth() || (now.getUTCMonth() === b.getUTCMonth() && now.getUTCDate() < b.getUTCDate())) {
    age -= 1;
  }
  return age < 18;
}

export default function NewProposalPage() {
  const router = useRouter();
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [errMsg, setErrMsg] = useState('');
  const [fields, setFields] = useState({});

  const [proposer, setProposer] = useState({
    fullName: '',
    dateOfBirth: '1994-05-10',
    gender: 'MALE',
    mobile: '',
    email: '',
    pan: '',
    address: '',
    occupation: '',
    tobaccoUse: false,
  });

  const [planId, setPlanId] = useState('');
  const [sumAssured, setSumAssured] = useState(1000000);
  const [termYears, setTermYears] = useState(15);
  const [paymentMode, setPaymentMode] = useState('YEARLY');

  const [nominees, setNominees] = useState([
    { fullName: '', relation: 'SPOUSE', dateOfBirth: '1995-01-01', sharePercent: 100, appointeeName: '', appointeeRelation: '' },
  ]);

  const { data: plansData, isError: plansError, error: plansErrObj, refetch: refetchPlans } = useQuery({
    queryKey: ['plans', 'active'],
    queryFn: () => apiFetch('/plans?activeOnly=true'),
  });
  const plans = plansData?.items || [];

  useEffect(() => {
    if (!planId && plans.length) setPlanId(String(plans[0].id));
  }, [plans, planId]);

  const quoteMut = useMutation({
    mutationFn: () =>
      apiFetch('/quotes', {
        method: 'POST',
        body: {
          planId: Number(planId),
          dateOfBirth: proposer.dateOfBirth,
          sumAssured: Number(sumAssured),
          termYears: Number(termYears),
          paymentMode,
          tobaccoUse: proposer.tobaccoUse,
        },
      }),
  });

  useEffect(() => {
    if (step === 1 && planId && proposer.dateOfBirth) {
      quoteMut.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, planId, sumAssured, termYears, paymentMode, proposer.dateOfBirth, proposer.tobaccoUse]);

  const shareTotal = useMemo(
    () => nominees.reduce((acc, n) => acc + Number(n.sharePercent || 0), 0),
    [nominees]
  );

  const createMut = useMutation({
    mutationFn: () =>
      apiFetch('/proposals', {
        method: 'POST',
        body: {
          proposer,
          planId: Number(planId),
          sumAssured: Number(sumAssured),
          termYears: Number(termYears),
          paymentMode,
          nominees: nominees.map((n) => ({
            ...n,
            sharePercent: Number(n.sharePercent),
          })),
        },
      }),
    onSuccess: (res) => {
      push(`Proposal ${res.proposalNumber} created!`, 'mint');
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      queryClient.invalidateQueries({ queryKey: ['uw'] });
      queryClient.invalidateQueries({ queryKey: ['agent'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      router.push(`/proposals/${res.id}`);
    },
    onError: (err) => {
      setErrMsg(err.message || 'Could not create proposal.');
      const nextFields = err.fields || {};
      setFields(nextFields);
      const keys = Object.keys(nextFields);
      if (keys.some((k) => k.startsWith('proposer.'))) setStep(0);
      else if (keys.some((k) => ['planId', 'sumAssured', 'termYears', 'paymentMode'].includes(k))) setStep(1);
      else if (keys.some((k) => k.startsWith('nominees'))) setStep(2);
    },
  });

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">New Proposal</h1>
        <p className="text-sm text-black/70">4-step proposal intake with live quote and nominee validation.</p>
      </div>

      <Stepper steps={['Proposer', 'Plan & Quote', 'Nominees', 'Review']} currentStep={step} />

      {errMsg && <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{errMsg}</div>}

      {step === 0 && (
        <Card title="Step 1: Proposer Details">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextField label="Full Name" value={proposer.fullName} onChange={(e) => setProposer({ ...proposer, fullName: e.target.value })} error={fields['proposer.fullName']} />
            <DateField label="Date of Birth" value={proposer.dateOfBirth} onChange={(e) => setProposer({ ...proposer, dateOfBirth: e.target.value })} error={fields['proposer.dateOfBirth']} />
            <Select
              label="Gender"
              value={proposer.gender}
              onChange={(e) => setProposer({ ...proposer, gender: e.target.value })}
              options={[{ value: 'MALE', label: 'Male' }, { value: 'FEMALE', label: 'Female' }, { value: 'OTHER', label: 'Other' }]}
            />
            <TextField label="Mobile (10 digits)" value={proposer.mobile} onChange={(e) => setProposer({ ...proposer, mobile: e.target.value })} error={fields['proposer.mobile']} />
            <TextField label="Email" type="email" value={proposer.email} onChange={(e) => setProposer({ ...proposer, email: e.target.value })} error={fields['proposer.email']} />
            <TextField label="PAN (e.g. ABCDE1234F)" value={proposer.pan} onChange={(e) => setProposer({ ...proposer, pan: e.target.value.toUpperCase() })} error={fields['proposer.pan']} />
            <TextField label="Occupation" value={proposer.occupation} onChange={(e) => setProposer({ ...proposer, occupation: e.target.value })} error={fields['proposer.occupation']} />
            <div className="sm:col-span-2">
              <TextArea label="Address" value={proposer.address} onChange={(e) => setProposer({ ...proposer, address: e.target.value })} error={fields['proposer.address']} />
            </div>
            <div className="sm:col-span-2">
              <Toggle label="Tobacco / Smoker" checked={proposer.tobaccoUse} onChange={(v) => setProposer({ ...proposer, tobaccoUse: v })} />
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <Button
              onClick={() => {
                const next = {};
                if (proposer.fullName.trim().length < 2) next['proposer.fullName'] = 'Enter full name (min 2 chars).';
                if (!/^\d{4}-\d{2}-\d{2}$/.test(proposer.dateOfBirth)) next['proposer.dateOfBirth'] = 'Use YYYY-MM-DD format.';
                if (!/^[0-9]{10}$/.test(proposer.mobile.trim())) next['proposer.mobile'] = 'Mobile must be 10 digits.';
                if (!/^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/.test(proposer.pan.trim())) next['proposer.pan'] = 'Invalid PAN (e.g. ABCDE1234F).';
                if (proposer.occupation.trim().length < 2) next['proposer.occupation'] = 'Enter occupation.';
                if (proposer.address.trim().length < 5) next['proposer.address'] = 'Enter complete address.';
                setFields(next);
                if (Object.keys(next).length) {
                  setErrMsg('Please fix the highlighted proposer fields before continuing.');
                  return;
                }
                setErrMsg('');
                setStep(1);
              }}
            >
              Next: Plan & Quote
            </Button>
          </div>
        </Card>
      )}

      {step === 1 && (
        <Card title="Step 2: Plan & Live Quote">
          {plansError && (
            <div className="mb-4 rounded-[16px] nb-border bg-[#FF5C5C]/20 p-3 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
              <span>{plansErrObj?.message || 'Failed to load active plans.'}</span>
              <Button size="sm" variant="secondary" onClick={() => refetchPlans()}>Retry</Button>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
            <Select
              label="Plan"
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              options={plans.map((p) => ({ value: String(p.id), label: `${p.name} (${p.planType})` }))}
            />
            <Select
              label="Payment Mode"
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              options={[
                { value: 'YEARLY', label: 'Yearly' },
                { value: 'HALF_YEARLY', label: 'Half-Yearly' },
                { value: 'QUARTERLY', label: 'Quarterly' },
                { value: 'MONTHLY', label: 'Monthly' },
              ]}
            />
            <MoneyField label="Sum Assured" value={sumAssured} onChange={(e) => setSumAssured(e.target.value)} />
            <TextField label="Term (Years)" type="number" value={termYears} onChange={(e) => setTermYears(e.target.value)} />
          </div>

          {quoteMut.isError && (
            <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 p-3 text-sm font-semibold text-[#D62828]">
              {quoteMut.error?.message || 'Invalid quote inputs. Check sum assured and term.'}
            </div>
          )}

          {quoteMut.data && (
            quoteMut.data.ok ? (
              <Breakdown
                title={`Live Quote — Instalment ${formatINR(quoteMut.data.installmentPremium)}`}
                steps={[
                  { label: 'Annual Premium', rule: 'BR-02–04', value: quoteMut.data.annualPremium },
                  { label: 'Instalment Premium', rule: `${quoteMut.data.installmentsPerYear}/year`, value: quoteMut.data.installmentPremium },
                ]}
                totalLabel="First Receipt Amount"
                totalAmount={quoteMut.data.installmentPremium}
              />
            ) : (
              <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 p-3 text-sm font-semibold">
                {(quoteMut.data.errors || []).join('; ')}
              </div>
            )
          )}

          <div className="mt-5 flex flex-wrap justify-between gap-3">
            <Button variant="secondary" onClick={() => setStep(0)}>Back</Button>
            <Button
              disabled={quoteMut.isPending || !planId || quoteMut.isError}
              onClick={() => {
                if (quoteMut.data && !quoteMut.data.ok) {
                  setErrMsg((quoteMut.data.errors || []).join('; '));
                  return;
                }
                if (!quoteMut.data) {
                  quoteMut.mutate();
                  return;
                }
                setErrMsg('');
                setStep(2);
              }}
            >
              Next: Nominees
            </Button>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card
          title="Step 3: Nominees (1–3)"
          subtitle={`Total share: ${shareTotal}% (must equal 100%)`}
          action={
            nominees.length < 3 && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  setNominees([...nominees, { fullName: '', relation: 'CHILD', dateOfBirth: '2010-01-01', sharePercent: 0, appointeeName: '', appointeeRelation: '' }])
                }
              >
                Add nominee
              </Button>
            )
          }
        >
          <div className="space-y-4">
            {fields.nominees && (
              <div className="rounded-[16px] nb-border bg-[#FF5C5C]/20 px-4 py-2.5 text-sm font-bold text-[#D62828]">
                {fields.nominees}
              </div>
            )}
            {nominees.map((n, idx) => {
              const minor = isMinor(n.dateOfBirth);
              return (
                <div key={idx} className="rounded-[18px] nb-border bg-[#EEF3FF] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">Nominee #{idx + 1}</span>
                    {nominees.length > 1 && (
                      <Button size="sm" variant="danger" onClick={() => setNominees(nominees.filter((_, i) => i !== idx))}>
                        Remove
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <TextField label="Full Name" value={n.fullName} error={fields[`nominees.${idx}.fullName`]} onChange={(e) => { const next = [...nominees]; next[idx].fullName = e.target.value; setNominees(next); }} />
                    <TextField label="Relation" value={n.relation} error={fields[`nominees.${idx}.relation`]} onChange={(e) => { const next = [...nominees]; next[idx].relation = e.target.value; setNominees(next); }} />
                    <DateField label="Date of Birth" value={n.dateOfBirth} error={fields[`nominees.${idx}.dateOfBirth`]} onChange={(e) => { const next = [...nominees]; next[idx].dateOfBirth = e.target.value; setNominees(next); }} />
                    <TextField label="Share %" type="number" value={n.sharePercent} error={fields[`nominees.${idx}.sharePercent`]} onChange={(e) => { const next = [...nominees]; next[idx].sharePercent = e.target.value; setNominees(next); }} />
                    {minor && (
                      <>
                        <TextField label="Appointee Name (required for minor)" value={n.appointeeName} error={fields[`nominees.${idx}.appointeeName`]} onChange={(e) => { const next = [...nominees]; next[idx].appointeeName = e.target.value; setNominees(next); }} />
                        <TextField label="Appointee Relation" value={n.appointeeRelation} error={fields[`nominees.${idx}.appointeeRelation`]} onChange={(e) => { const next = [...nominees]; next[idx].appointeeRelation = e.target.value; setNominees(next); }} />
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap justify-between gap-3">
            <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
            <Button
              onClick={() => {
                if (Math.round(shareTotal * 100) !== 10000) {
                  setFields({ nominees: `Nominee shares currently total ${shareTotal}%. Must equal 100%.` });
                  setErrMsg('Total nominee share must equal 100%.');
                  return;
                }
                const invalidNom = nominees.find(
                  (n) =>
                    n.fullName.trim().length < 2 ||
                    n.relation.trim().length < 2 ||
                    (isMinor(n.dateOfBirth) && (!n.appointeeName.trim() || !n.appointeeRelation.trim()))
                );
                if (invalidNom) {
                  setFields({ nominees: 'Complete every nominee name, relation, and appointee details if minor.' });
                  setErrMsg('Complete all nominee details before reviewing.');
                  return;
                }
                setFields({});
                setErrMsg('');
                setStep(3);
              }}
            >
              Next: Review
            </Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card title="Step 4: Review & Submit">
          <div className="space-y-3 text-sm mb-5">
            <div><strong>Proposer:</strong> {proposer.fullName} ({proposer.mobile}, PAN {proposer.pan})</div>
            <div><strong>Coverage:</strong> Sum Assured {formatINR(sumAssured)} · {termYears} yrs · {paymentMode}</div>
            <div><strong>Nominees:</strong> {nominees.map((n) => `${n.fullName} (${n.sharePercent}%)`).join(', ')}</div>
          </div>
          <div className="flex flex-wrap justify-between gap-3">
            <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
            <Button loading={createMut.isPending} onClick={() => { setErrMsg(''); createMut.mutate(); }}>
              Submit proposal
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
