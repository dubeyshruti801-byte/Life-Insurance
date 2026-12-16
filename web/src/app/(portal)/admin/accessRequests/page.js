'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, DataTable, Modal, Select, Skeleton, StatusChip, TextField, useToast } from '@/components/ui';

export default function AccessRequestsPage() {
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null);
  const [role, setRole] = useState('CUSTOMER');
  const [tempPwd, setTempPwd] = useState('Demo@1234');
  const [showPwd, setShowPwd] = useState(false);
  const [pageErr, setPageErr] = useState('');
  const [modalErr, setModalErr] = useState('');
  const [fields, setFields] = useState({});

  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (status) qs.set('status', status);
  if (search) qs.set('search', search);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['accessRequests', qs.toString()],
    queryFn: () => apiFetch(`/accessRequests?${qs.toString()}`),
  });

  const decideMut = useMutation({
    mutationFn: ({ id, decision }) =>
      apiFetch(`/accessRequests/${id}`, {
        method: 'PATCH',
        body:
          decision === 'APPROVED'
            ? { decision, role, temporaryPassword: tempPwd }
            : { decision },
      }),
    onSuccess: (res) => {
      push(`Request ${res.status.toLowerCase()}.`, 'mint');
      setTarget(null);
      setPageErr('');
      setModalErr('');
      setFields({});
      queryClient.invalidateQueries({ queryKey: ['accessRequests'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err, vars) => {
      const msg = err.message || 'Action failed.';
      if (vars.decision === 'APPROVED') {
        setModalErr(msg);
        setFields(err.fields || {});
      } else {
        setPageErr(msg);
        push(msg, 'coral');
      }
    },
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
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="mint"
              onClick={() => {
                setPageErr('');
                setModalErr('');
                setFields({});
                setTarget(r);
                setRole(r.requestedRole);
              }}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="danger"
              loading={decideMut.isPending && decideMut.variables?.id === r.id}
              onClick={() => {
                setPageErr('');
                decideMut.mutate({ id: r.id, decision: 'REJECTED' });
              }}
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
        {pageErr && (
          <div className="mb-4 rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{pageErr}</div>
        )}
        <div className="max-w-xs mb-4">
          <Select
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All' },
              { value: 'PENDING', label: 'Pending' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'REJECTED', label: 'Rejected' },
            ]}
          />
        </div>
        {isLoading ? (
          <Skeleton className="h-48" />
        ) : isError ? (
          <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">{error?.message || 'Failed to load access requests.'}</span>
            <Button size="sm" variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={data?.items || []}
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            page={page}
            limit={data?.limit || 20}
            total={data?.total || 0}
            onPageChange={setPage}
          />
        )}
      </Card>

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={`Approve ${target?.fullName || ''}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button>
            <Button
              variant="mint"
              loading={decideMut.isPending}
              onClick={() => {
                setModalErr('');
                setFields({});
                decideMut.mutate({ id: target.id, decision: 'APPROVED' });
              }}
            >
              Create account
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalErr && <p className="text-xs font-bold text-[#D62828]">{modalErr}</p>}
          <Select
            label="Assign Role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            error={fields.role}
            options={[
              { value: 'CUSTOMER', label: 'Customer' },
              { value: 'AGENT', label: 'Agent' },
              { value: 'CASHIER', label: 'Cashier' },
              { value: 'UNDERWRITER', label: 'Underwriter' },
              { value: 'CLAIMS_OFFICER', label: 'Claims Officer' },
            ]}
          />
          <TextField
            label="Temporary Password"
            type={showPwd ? 'text' : 'password'}
            value={tempPwd}
            onChange={(e) => setTempPwd(e.target.value)}
            error={fields.temporaryPassword}
            rightSlot={
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#EEF3FF] cursor-pointer"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />
        </div>
      </Modal>
    </div>
  );
}
