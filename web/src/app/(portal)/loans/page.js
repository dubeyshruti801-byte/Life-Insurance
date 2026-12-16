'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { usePortalUser } from '../layout';
import {
  Button,
  Card,
  DataTable,
  EmptyState,
  Modal,
  MoneyField,
  Select,
  Skeleton,
  StatusChip,
  TextArea,
  useToast,
} from '@/components/ui';

export default function LoansQueuePage() {
  const { user } = usePortalUser();
  const { push } = useToast();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null);
  const [decision, setDecision] = useState('APPROVED');
  const [approvedAmount, setApprovedAmount] = useState('');
  const [reason, setReason] = useState('');
  const [modalErr, setModalErr] = useState('');

  const params = new URLSearchParams({ page: String(page), limit: '20' });
  if (status) params.set('status', status);
  if (search) params.set('search', search);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['loans', params.toString()],
    queryFn: () => apiFetch(`/loans?${params.toString()}`),
  });

  const decideMut = useMutation({
    mutationFn: () =>
      apiFetch(`/loans/${target.id}/decision`, {
        method: 'PATCH',
        body: {
          decision,
          approvedAmount: decision === 'APPROVED' ? Number(approvedAmount) : undefined,
          reason: reason || null,
        },
      }),
    onSuccess: () => {
      push(`Loan ${decision.toLowerCase()}.`, 'mint');
      setTarget(null);
      setReason('');
      for (const key of [['loans'], ['claimsOfficer'], ['policies'], ['dashboard'], ['reports']]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
    onError: (err) => setModalErr(err.message || 'Action failed.'),
  });

  if (isLoading) return <Skeleton className="h-56" />;
  if (isError) {
    const is501 = error?.status === 501;
    return (
      <EmptyState
        title={is501 ? 'Loans unavailable' : 'Could not load loans'}
        description={
          is501
            ? 'Policy loan service is currently unavailable.'
            : error?.message
        }
        action={!is501 ? <Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button> : undefined}
      />
    );
  }

  const isCO = user?.role === 'CLAIMS_OFFICER';

  const columns = [
    {
      key: 'policyNumber',
      label: 'Policy',
      render: (row) => (
        <Link href={`/policies/${row.policyId}/loan`} className="font-bold text-[#2B4EFF] hover:underline">
          {row.policyNumber || `#${row.policyId}`}
        </Link>
      ),
    },
    { key: 'proposerName', label: 'Customer' },
    { key: 'principalRequested', label: 'Requested', type: 'money' },
    { key: 'principalApproved', label: 'Approved', type: 'money' },
    { key: 'totalOutstanding', label: 'Total Due', type: 'money' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusChip status={row.status} />,
    },
    ...(isCO
      ? [
          {
            key: 'actions',
            label: 'Action',
            sortable: false,
            render: (row) =>
              row.status === 'REQUESTED' ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="mint"
                    onClick={() => {
                      setModalErr('');
                      setTarget(row);
                      setDecision('APPROVED');
                      setApprovedAmount(String(row.principalRequested));
                    }}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      setModalErr('');
                      setTarget(row);
                      setDecision('REJECTED');
                    }}
                  >
                    Reject
                  </Button>
                </div>
              ) : (
                '—'
              ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Policy Loans</h1>

      <Card>
        <div className="max-w-xs mb-4">
          <Select
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'REQUESTED', label: 'Requested' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'REJECTED', label: 'Rejected' },
              { value: 'CLOSED', label: 'Closed' },
              { value: 'FORECLOSED', label: 'Foreclosed' },
            ]}
          />
        </div>
        <DataTable
          columns={columns}
          rows={data?.items || []}
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search policy # or customer..."
          page={page}
          limit={data?.limit || 20}
          total={data?.total || 0}
          onPageChange={setPage}
        />
      </Card>

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={`${decision === 'APPROVED' ? 'Approve' : 'Reject'} Loan`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={decision === 'APPROVED' ? 'mint' : 'danger'}
              loading={decideMut.isPending}
              onClick={() => decideMut.mutate()}
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {modalErr && <p className="text-xs font-bold text-[#D62828]">{modalErr}</p>}
          {decision === 'APPROVED' && (
            <MoneyField
              label="Approved amount"
              value={approvedAmount}
              onChange={(e) => setApprovedAmount(e.target.value)}
            />
          )}
          <TextArea
            label={decision === 'REJECTED' ? 'Reason (required)' : 'Note (optional)'}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
