'use client';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui';
import { formatINR } from '@/lib/format';

const PALETTE = ['#2B4EFF', '#2EE6A6', '#FFC229', '#BBA6FF', '#FF5C5C', '#000000'];

export function NbBarChartCard({
  title,
  subtitle,
  data = [],
  dataKey = 'value',
  nameKey = 'name',
  isMoney = false,
  color = '#2B4EFF',
}) {
  return (
    <Card title={title} subtitle={subtitle}>
      {!data.length ? (
        <p className="text-sm text-black/65 py-8 text-center">No chart data yet.</p>
      ) : (
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 12, left: isMoney ? 6 : -12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#00000022" />
              <XAxis
                dataKey={nameKey}
                interval={0}
                tickMargin={8}
                tick={{ fontSize: 11, fontWeight: 700, fill: '#000000' }}
              />
              <YAxis
                allowDecimals={isMoney}
                width={isMoney ? 60 : 36}
                tick={{ fontSize: 11, fill: '#000000' }}
              />
              <Tooltip formatter={(val) => (isMoney ? formatINR(val) : Number(val).toLocaleString('en-IN'))} />
              <Bar dataKey={dataKey} fill={color} stroke="#000000" strokeWidth={2} radius={[8, 8, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export function NbDonutChartCard({ title, subtitle, data = [], isMoney = false }) {
  const nonZero = data.filter((d) => Number(d.value) > 0);
  return (
    <Card title={title} subtitle={subtitle}>
      {!nonZero.length ? (
        <p className="text-sm text-black/65 py-8 text-center">No active records to chart yet.</p>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <div className="h-44 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nonZero}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={42}
                  outerRadius={72}
                  paddingAngle={2}
                  stroke="#000000"
                  strokeWidth={2}
                >
                  {nonZero.map((entry, idx) => (
                    <Cell key={entry.name} fill={entry.color || PALETTE[idx % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => (isMoney ? formatINR(val) : Number(val).toLocaleString('en-IN'))} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-2 w-full text-xs font-bold">
            {nonZero.map((entry, idx) => (
              <div
                key={entry.name}
                className="inline-flex items-center gap-2 rounded-full nb-border bg-white px-3 py-1"
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full border border-black shrink-0"
                  style={{ backgroundColor: entry.color || PALETTE[idx % PALETTE.length] }}
                />
                <span>{entry.name}</span>
                <span className="tabular-money font-extrabold">
                  {isMoney ? formatINR(entry.value) : Number(entry.value).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

export function WorkflowDiagramCard({ title = 'End-to-End Policy Lifecycle', steps = [] }) {
  return (
    <Card title={title} tone="paper">
      <div className="flex flex-wrap items-center gap-2.5">
        {steps.map((s, idx) => (
          <div key={s.label} className="flex items-center gap-2.5">
            <div
              className={`rounded-[14px] nb-border px-3.5 py-2 text-xs font-bold ${
                s.active ? 'bg-[#FFC229]' : 'bg-white'
              }`}
            >
              <div>{s.label}</div>
              {s.role && <div className="text-[10px] font-semibold text-black/65">{s.role}</div>}
            </div>
            {idx < steps.length - 1 && <span className="font-extrabold text-black">→</span>}
          </div>
        ))}
      </div>
    </Card>
  );
}
