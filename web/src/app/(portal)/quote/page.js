'use client';
import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { formatINR } from '@/lib/format';
import { Breakdown, Button, Card, DateField, MoneyField, Select, Skeleton, StatCard, Toggle } from '@/components/ui';

export default function QuotePage() {
  const [planId, setPlanId] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1996-06-15');
  const [sumAssured, setSumAssured] = useState(1000000);
  const [termYears, setTermYears] = useState(20);
  const [paymentMode, setPaymentMode] = useState('YEARLY');
  const [tobaccoUse, setTobaccoUse] = useState(false);

  const { data: plansData, isLoading: loadingPlans, isError: plansError, error: plansErrObj, refetch: refetchPlans } = useQuery({
    queryKey: ['plans', 'active'],
    queryFn: () => apiFetch('/plans?activeOnly=true'),
  });

  const plans = plansData?.items || [];
  const selectedPlan = plans.find((p) => String(p.id) === String(planId));
  useEffect(() => {
    if (!planId && plans.length) {
      setPlanId(String(plans[0].id));
    }
  }, [plans, planId]);

  const quoteMut = useMutation({
    mutationFn: () =>
      apiFetch('/quotes', {
        method: 'POST',
        body: {
          planId: Number(planId),
          dateOfBirth,
          sumAssured: Number(sumAssured),
          termYears: Number(termYears),
          paymentMode,
          tobaccoUse,
        },
      }),
  });

  const res = quoteMut.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Premium Quote Calculator</h1>
        <p className="text-sm text-black/70">Server-side calculation (BR-01 to BR-04) with full working shown.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Quote Inputs">
          {loadingPlans ? (
            <Skeleton className="h-64" />
          ) : plansError ? (
            <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold">{plansErrObj?.message || 'Could not load insurance plans.'}</span>
              <Button size="sm" variant="secondary" onClick={() => refetchPlans()}>Retry</Button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                quoteMut.mutate();
              }}
              className="space-y-4"
            >
              <Select
                label="Plan"
                value={planId}
                onChange={(e) => setPlanId(e.target.value)}
                options={plans.map((p) => ({ value: String(p.id), label: `${p.name} (${p.planType})` }))}
              />
              <DateField label="Date of birth" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
              <MoneyField
                label="Sum Assured"
                value={sumAssured}
                onChange={(e) => setSumAssured(e.target.value)}
                hint={selectedPlan ? `Range ${formatINR(selectedPlan.minSumAssured)} – ${formatINR(selectedPlan.maxSumAssured)}` : undefined}
              />
              <div>
                <div className="flex justify-between text-sm font-bold mb-1">
                  <span>Policy Term</span>
                  <span>{termYears} years</span>
                </div>
                <input
                  type="range"
                  min={selectedPlan ? Math.min(5, selectedPlan.minTerm) : 5}
                  max={selectedPlan ? Math.max(30, selectedPlan.maxTerm) : 30}
                  value={termYears}
                  onChange={(e) => setTermYears(Number(e.target.value))}
                  className="w-full accent-[#2B4EFF]"
                />
                {selectedPlan && (
                  <p className="text-xs text-black/65 mt-1">
                    Plan limits: {selectedPlan.minTerm}–{selectedPlan.maxTerm} yrs · Entry age {selectedPlan.minEntryAge}–{selectedPlan.maxEntryAge}
                  </p>
                )}
              </div>
              <Select
                label="Payment Mode"
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                options={[
                  { value: 'YEARLY', label: 'Yearly' },
                  { value: 'HALF_YEARLY', label: 'Half-Yearly (+2%)' },
                  { value: 'QUARTERLY', label: 'Quarterly (+4%)' },
                  { value: 'MONTHLY', label: 'Monthly (+6%)' },
                ]}
              />
              <Toggle label="Tobacco / Smoker" checked={tobaccoUse} onChange={setTobaccoUse} description="Applies 25% loading (BR-04)" />
              <Button type="submit" loading={quoteMut.isPending} disabled={!planId} className="w-full">
                Calculate quote
              </Button>
            </form>
          )}
        </Card>

        <Card title="Quote Result">
          {quoteMut.isError ? (
            <div className="rounded-[18px] nb-border bg-[#FF5C5C]/25 p-4 text-sm font-semibold text-[#D62828]">
              {quoteMut.error?.message || 'Unable to calculate quote. Check your input values.'}
            </div>
          ) : !res ? (
            <p className="text-sm text-black/70">Enter details and click Calculate quote to view the premium breakdown.</p>
          ) : !res.ok ? (
            <div className="rounded-[18px] nb-border bg-[#FF5C5C]/25 p-4 space-y-2">
              <div className="font-display text-lg font-bold">Quote Refused (Age {res.age})</div>
              <ul className="list-disc pl-5 text-sm font-semibold space-y-1">
                {(res.errors || []).map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard label="Annual Premium" value={res.annualPremium} isMoney tone="lilac" />
                <StatCard
                  label={`Instalment (${res.installmentsPerYear}/yr)`}
                  value={res.installmentPremium}
                  isMoney
                  tone="mint"
                />
              </div>

              <Breakdown
                title="Show premium calculation (BR-01 to BR-04)"
                steps={[
                  { label: `Age on business date`, rule: 'BR-01 / G8', value: `${res.age} yrs`, isMoney: false },
                  { label: `Base premium (rate ₹${res.ratePer1000} / 1000)`, rule: 'BR-02', value: res.basePremium },
                  { label: `Term adjustment (factor ${res.termFactor})`, rule: 'BR-02', value: res.termAdjustment },
                  { label: 'High sum assured rebate', rule: 'BR-03 (₹0.20/1000 for ≥ ₹10L)', value: -res.rebate },
                  { label: 'Tobacco loading', rule: 'BR-04 (+25%)', value: res.tobaccoExtra },
                  { label: `Modal loading (${(res.modalLoading * 100).toFixed(0)}%)`, rule: 'BR-04', value: `${(res.modalLoading * 100).toFixed(0)}%`, isMoney: false },
                ]}
                totalLabel="Payable per instalment"
                totalAmount={res.installmentPremium}
              />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
