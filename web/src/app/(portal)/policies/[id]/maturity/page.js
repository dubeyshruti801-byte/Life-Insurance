'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiFetch } from '@/lib/apiClient';
import { formatINR } from '@/lib/format';
import {
  Breakdown,
  Button,
  Card,
  DateField,
  EmptyState,
  Skeleton,
  StatCard,
  StatusChip,
} from '@/components/ui';

export default function PolicyMaturityPage() {
  const { id } = useParams();
  const [asOnDate, setAsOnDate] = useState('');

  const qs = asOnDate ? `?asOnDate=${asOnDate}` : '';
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['maturity', id, asOnDate],
    queryFn: () => apiFetch(`/maturity/${id}${qs}`),
  });

  if (isLoading) return <Skeleton className="h-72" />;
  if (isError || !data) {
    return (
      <EmptyState
        title="Maturity projection unavailable"
        description={error?.message || 'Unable to load maturity projection.'}
        action={<Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button>}
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card
        title="Maturity Value Projection"
        subtitle={`Evaluated as of ${data.asOnDate}`}
        action={
          <div className="w-full sm:w-48">
            <DateField
              label="As-on date"
              value={asOnDate || data.asOnDate}
              onChange={(e) => setAsOnDate(e.target.value)}
            />
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
          <StatCard label="Sum Assured" value={data.sumAssured} isMoney />
          <StatCard label="Total Reversionary Bonus" value={data.totalBonus} isMoney tone="lilac" />
          <StatCard label="Terminal Bonus (5%)" value={data.terminalBonus} isMoney tone="marigold" />
          <StatCard label="Total Maturity Value" value={data.total} isMoney tone="mint" />
        </div>

        <Breakdown
          title="Show maturity calculation (BR-10)"
          steps={[
            { label: 'Sum Assured', rule: 'BR-10: 0 for Term plans', value: data.sumAssured },
            {
              label: `Reversionary Bonus (${data.yearsOnTime} on-time years)`,
              rule: 'BR-10: Year counts only if every instalment was paid within grace',
              value: data.totalBonus,
            },
            {
              label: 'Terminal Bonus (5% of Sum Assured)',
              rule: data.everLapsed ? 'Forfeited because policy history has LAPSED or PAID_UP' : 'BR-10: Never lapsed',
              value: data.terminalBonus,
            },
          ]}
          totalLabel="Total Maturity Benefit"
          totalAmount={data.total}
        />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Bonus by Policy Year" className="min-w-0">
          {!data.years?.length ? (
            <EmptyState title="No yearly bonus entries" description="Term plans pay no maturity bonus." />
          ) : (
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.years}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#00000022" />
                  <XAxis dataKey="year" tickFormatter={(v) => `Y${v}`} tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} width={56} />
                  <Tooltip formatter={(val) => formatINR(val)} />
                  <Bar dataKey="bonus" fill="#2B4EFF" stroke="#000000" strokeWidth={2} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Year-by-Year Breakdown">
          <div className="max-h-64 overflow-y-auto divide-y-2 divide-black/10 text-sm">
            {data.years.map((y) => (
              <div key={y.year} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="font-bold">Year {y.year}</span>
                <div className="flex items-center gap-2 sm:gap-3">
                  <StatusChip status={y.paidOnTime ? 'PAID' : 'DUE'} label={y.paidOnTime ? 'On Time' : 'Missed'} />
                  <span className="font-bold tabular-money sm:w-24 text-right">{formatINR(y.bonus)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
