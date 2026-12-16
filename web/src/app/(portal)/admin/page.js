'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { FileText, IndianRupee, AlertCircle, ShieldAlert, Skull, Landmark } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiFetch } from '@/lib/apiClient';
import { formatINR } from '@/lib/format';
import { Button, Card, EmptyState, Skeleton, StatCard, TextField } from '@/components/ui';

export default function AdminHomePage() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [monthEdited, setMonthEdited] = useState(false);

  const { data: sysData } = useQuery({
    queryKey: ['system', 'businessDate'],
    queryFn: () => apiFetch('/system/businessDate', { skipAuthRedirect: true }),
    retry: false,
  });

  useEffect(() => {
    if (!monthEdited && sysData?.businessDate) {
      setMonth(sysData.businessDate.slice(0, 7));
    }
  }, [sysData, monthEdited]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard', month],
    queryFn: () => apiFetch(`/dashboard?month=${month}`),
  });

  const chartData = data
    ? [
        { name: 'Collected', amount: Number(data.premiumCollected || 0) },
        { name: 'Loans Out', amount: Number(data.loanOutstanding || 0) },
      ]
    : [];

  const countData = data
    ? [
        { name: 'Issued', count: Number(data.policiesIssued || 0) },
        { name: 'Overdue', count: Number(data.installmentsOverdue || 0) },
        { name: 'Lapsed', count: Number(data.policiesLapsed || 0) },
        { name: 'Claims', count: Number(data.openClaims || 0) },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Admin Command Center</h1>
          <p className="text-sm text-black/70">Manage plans, users, access requests, and the business date time machine.</p>
        </div>
        <div className="w-full sm:w-44">
          <TextField
            label="Month"
            type="month"
            value={month}
            onChange={(e) => {
              setMonthEdited(true);
              setMonth(e.target.value);
            }}
          />
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-44" />
      ) : isError || !data ? (
        <EmptyState
          title="Could not load dashboard metrics"
          description={error?.message || 'Ensure the API server and MySQL database are running.'}
          action={
            <Button size="sm" variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard label="Policies Issued" value={data.policiesIssued ?? 0} icon={FileText} tone="mint" href="/reports?type=collection" />
            <StatCard label="Premium Collected" value={data.premiumCollected ?? 0} isMoney icon={IndianRupee} tone="cobalt" href="/reports?type=collection" />
            <StatCard label="Instalments Overdue" value={data.installmentsOverdue ?? 0} icon={AlertCircle} tone="marigold" href="/reports?type=premiumDue" />
            <StatCard label="Policies Lapsed" value={data.policiesLapsed ?? 0} icon={ShieldAlert} tone="coral" href="/reports?type=lapsedRevived" />
            <StatCard label="Open Claims" value={data.openClaims ?? 0} icon={Skull} tone="lilac" href="/claims" />
            <StatCard label="Loan Outstanding" value={data.loanOutstanding ?? 0} isMoney icon={Landmark} href="/reports?type=loanLedger" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card title="Financial Snapshot" className="min-w-0">
              <div className="h-60 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#00000022" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 11 }} width={52} />
                    <Tooltip formatter={(v) => formatINR(v)} />
                    <Bar dataKey="amount" fill="#2B4EFF" stroke="#000" strokeWidth={2} radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Operational Counts" className="min-w-0">
              <div className="h-60 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={countData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#00000022" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 11 }} width={36} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#FFC229" stroke="#000" strokeWidth={2} radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </>
      )}

      <Card title="Quick Actions">
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/plans"><Button>Manage Plans</Button></Link>
          <Link href="/admin/users"><Button variant="secondary">Manage Users</Button></Link>
          <Link href="/admin/accessRequests"><Button variant="accent">Review Access Requests</Button></Link>
          <Link href="/admin/timeMachine"><Button variant="mint">Open Time Machine</Button></Link>
        </div>
      </Card>
    </div>
  );
}
