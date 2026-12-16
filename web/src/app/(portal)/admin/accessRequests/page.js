'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, DataTable, Modal, Select, Skeleton, StatusChip, TextField, useToast } from '@/components/ui';

export default function AccessRequestsPage() {
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const [target, setTarget] = useState(null);
  const [role, setRole] = useState('CUSTOMER');
  const [tempPwd, setTempPwd] = useState('Demo@1234');
  const [errMsg, setErrMsg] = useState('');

  const qs = status ? `?status=${status}` : '';
  const { data, isLoading } = useQuery({
    queryKey: ['accessRequests', qs],
    queryFn: () => apiFetch(`/accessRequests${qs}`),
  });

  const decideMut = useMutation({
    mutationFn: ({ id, decision }) =>
      apiFetch(`/accessRequests/${id}`, {
        method: 'PATCH',
        body: { decision, role, temporaryPassword: tempPwd },
      }),
    onSuccess: (res) => {
      push(`Request ${res.status.toLowerCase()}.`, 'mint');
      setTarget(null);
      queryClient.invalidateQueries({ queryKey: ['accessRequests'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => setErrMsg(err.message || 'Action failed.'),
  });

  const columns = [
    { key: 'fullName', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'requestedRole', label: 'Requested Role' },
    { key: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      render: (r) =>
        r.status === 'PENDING' ? (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="mint"
              onClick={() => {
                setErrMsg('');
                setTarget(r);
                setRole(r.requestedRole);
              }}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => decideMut.mutate({ id: r.id, decision: 'REJECTED' })}
            >
              Reject
            </Button>
          </div>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Access Requests</h1>
      <Card>
        <div className="max-w-xs mb-4">
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All' },
              { value: 'PENDING', label: 'Pending' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'REJECTED', label: 'Rejected' },
            ]}
          />
        </div>
        {isLoading ? <Skeleton className="h-48" /> : <DataTable columns={columns} rows={data?.items || []} />}
      </Card>

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={`Approve ${target?.fullName || ''}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button>
            <Button variant="mint" loading={decideMut.isPending} onClick={() => decideMut.mutate({ id: target.id, decision: 'APPROVED' })}>
              Create account
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {errMsg && <p className="text-xs font-bold text-[#D62828]">{errMsg}</p>}
          <Select
            label="Assign Role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            options={[
              { value: 'CUSTOMER', label: 'Customer' },
              { value: 'AGENT', label: 'Agent' },
              { value: 'CASHIER', label: 'Cashier' },
              { value: 'UNDERWRITER', label: 'Underwriter' },
              { value: 'CLAIMS_OFFICER', label: 'Claims Officer' },
            ]}
          />
          <TextField label="Temporary Password" value={tempPwd} onChange={(e) => setTempPwd(e.target.value)} />
        </div>
      </Modal>
    </div>
  );
}
