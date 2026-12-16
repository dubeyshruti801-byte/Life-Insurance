'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../layout';
import {
  Button,
  Card,
  DataTable,
  DateField,
  Select,
  Skeleton,
  StatusChip,
} from '@/components/ui';
import { formatINR } from '@/lib/format';

export default function InstallmentsPage() {
  const { user } = usePortalUser();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('DUE');
  const [mode, setMode] = useState('');
  const [planId, setPlanId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const queryParams = new URLSearchParams();
  queryParams.set('page', String(page));
  queryParams.set('limit', '20');
  if (search) queryParams.set('search', search);
  if (status) queryParams.set('status', status);
  if (mode) queryParams.set('mode', mode);
  if (planId) queryParams.set('planId', planId);
  if (agentId) queryParams.set('agentId', agentId);
  if (from) queryParams.set('from', from);
  if (to) queryParams.set('to', to);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['installments', queryParams.toString()],
    queryFn: () => apiFetch(`/installments?${queryParams.toString()}`),
  });

  const { data: plansData } = useQuery({
    queryKey: ['plans', 'filter'],
    queryFn: async () => {
      try {
        return await apiFetch('/plans', { skipAuthRedirect: true });
      } catch {
        return { items: [] };
      }
    },
  });

  const isStaff = ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER'].includes(user?.role);

  const { data: agentsData } = useQuery({
    queryKey: ['users', 'agents'],
    enabled: isStaff,
    queryFn: async () => {
      try {
        return await apiFetch('/users/agents', { skipAuthRedirect: true });
      } catch {
        return { items: [] };
      }
    },
  });

  const items = data?.items || [];
  const totalAmount = useMemo(
    () => items.reduce((acc, item) => acc + Number(item.amount || 0), 0),
    [items]
  );

  const canRecordPayment = ['CASHIER', 'AGENT'].includes(user?.role);

  const columns = [
    {
      key: 'policyNumber',
      label: 'Policy',
      render: (row) => (
        <Link href={`/policies/${row.policyId}/overview`} className="font-bold text-[#2B4EFF] hover:underline">
          {row.policyNumber}
        </Link>
      ),
    },
    { key: 'proposerName', label: 'Customer' },
    { key: 'planName', label: 'Plan' },
    { key: 'paymentMode', label: 'Mode' },
    { key: 'dueDate', label: 'Due Date', type: 'date' },
    { key: 'amount', label: 'Amount', type: 'money' },
    {
      key: 'daysOverdue',
      label: 'Overdue',
      render: (row) => (row.daysOverdue > 0 ? `${row.daysOverdue}d` : '—'),
    },
    {
      key: 'lapseRisk',
      label: 'Lapse Risk',
      render: (row) => <StatusChip status={row.lapseRisk} />,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusChip status={row.status} />,
    },
    ...(canRecordPayment
      ? [
          {
            key: 'actions',
            label: 'Action',
            sortable: false,
            render: (row) =>
              row.status === 'DUE' && row.policyStatus === 'IN_FORCE' ? (
                <Link
                  href={`/receipts/new?policyId=${row.policyId}`}
                  className="inline-flex rounded-[12px] nb-border bg-[#FFC229] px-3 py-1 text-xs font-bold"
                >
                  Collect
                </Link>
              ) : (
                '—'
              ),
          },
        ]
      : []),
  ];

  const planOptions = [
    { value: '', label: 'All plans' },
    ...((plansData?.items || plansData || []).map((p) => ({ value: String(p.id), label: p.name }))),
  ];

  const agentOptions = [
    { value: '', label: 'All agents' },
    ...((agentsData?.items || agentsData || []).map((a) => ({ value: String(a.id), label: a.fullName }))),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Due List & Instalments</h1>
          <p className="text-sm text-black/70">
            Track upcoming and overdue instalments{data?.businessDate ? ` as of ${data.businessDate}` : ''}.
          </p>
        </div>
        {canRecordPayment && (
          <Link href="/receipts/new">
            <Button>Record payment</Button>
          </Link>
        )}
      </div>

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 mb-5">
          <Select
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All' },
              { value: 'DUE', label: 'Due' },
              { value: 'PAID', label: 'Paid' },
            ]}
          />
          <Select
            label="Mode"
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All modes' },
              { value: 'YEARLY', label: 'Yearly' },
              { value: 'HALF_YEARLY', label: 'Half-Yearly' },
              { value: 'QUARTERLY', label: 'Quarterly' },
              { value: 'MONTHLY', label: 'Monthly' },
            ]}
          />
          <Select
            label="Plan"
            value={planId}
            onChange={(e) => {
              setPlanId(e.target.value);
              setPage(1);
            }}
            options={planOptions}
          />
          {isStaff && (
            <Select
              label="Agent"
              value={agentId}
              onChange={(e) => {
                setAgentId(e.target.value);
                setPage(1);
              }}
              options={agentOptions}
            />
          )}
          <DateField
            label="From"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
          <DateField
            label="To"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12" />
            <Skeleton className="h-48" />
          </div>
        ) : isError ? (
          <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">{error?.message || 'Could not load instalments.'}</span>
            <Button size="sm" variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={items}
            totals={items.length ? { amount: totalAmount } : null}
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            searchPlaceholder="Search policy number, customer, plan..."
            page={page}
            limit={data?.limit || 20}
            total={data?.total || 0}
            onPageChange={setPage}
            emptyTitle="No instalments found"
            emptyDescription="Try clearing filters or changing the date range."
          />
        )}
      </Card>
    </div>
  );
}
