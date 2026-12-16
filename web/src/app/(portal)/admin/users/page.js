'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, DataTable, Modal, Select, Skeleton, StatusChip, TextField, useToast } from '@/components/ui';

export default function UsersPage() {
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [openCreate, setOpenCreate] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [newRole, setNewRole] = useState('AGENT');
  const [password, setPassword] = useState('Demo@1234');
  const [showPwd, setShowPwd] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const [fields, setFields] = useState({});

  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (search) qs.set('search', search);
  if (role) qs.set('role', role);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['users', qs.toString()],
    queryFn: () => apiFetch(`/users?${qs.toString()}`),
  });

  const createMut = useMutation({
    mutationFn: () =>
      apiFetch('/users', {
        method: 'POST',
        body: { fullName, email, mobile: mobile || null, role: newRole, password },
      }),
    onSuccess: () => {
      push('User created.', 'mint');
      setFields({});
      setOpenCreate(false);
      setFullName('');
      setEmail('');
      setMobile('');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => {
      setErrMsg(err.message || 'Could not create user.');
      setFields(err.fields || {});
    },
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, isActive }) =>
      apiFetch(`/users/${id}`, { method: 'PATCH', body: { isActive } }),
    onSuccess: () => {
      push('User status updated.', 'mint');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => push(err.message || 'Could not update user status.', 'coral'),
  });

  const unlockMut = useMutation({
    mutationFn: (id) => apiFetch(`/users/${id}/unlock`, { method: 'PATCH' }),
    onSuccess: () => {
      push('User unlocked.', 'mint');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => push(err.message || 'Could not unlock user.', 'coral'),
  });

  const columns = [
    { key: 'fullName', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'role', label: 'Role' },
    {
      key: 'isActive',
      label: 'State',
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          <StatusChip status={r.isActive ? 'IN_FORCE' : 'LAPSED'} label={r.isActive ? 'Active' : 'Inactive'} />
          {r.isLocked && <StatusChip status="PENDING" label="Locked" />}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (r) => (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => toggleMut.mutate({ id: r.id, isActive: !r.isActive })}>
            {r.isActive ? 'Deactivate' : 'Activate'}
          </Button>
          {r.isLocked && (
            <Button size="sm" variant="accent" onClick={() => unlockMut.mutate(r.id)}>
              Unlock
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Users</h1>
        <Button
          onClick={() => {
            setErrMsg('');
            setFields({});
            setOpenCreate(true);
          }}
        >
          Create user
        </Button>
      </div>

      <Card>
        <div className="max-w-xs mb-4">
          <Select
            label="Role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All roles' },
              { value: 'ADMIN', label: 'Admin' },
              { value: 'UNDERWRITER', label: 'Underwriter' },
              { value: 'CASHIER', label: 'Cashier' },
              { value: 'CLAIMS_OFFICER', label: 'Claims Officer' },
              { value: 'AGENT', label: 'Agent' },
              { value: 'CUSTOMER', label: 'Customer' },
            ]}
          />
        </div>
        {isLoading ? (
          <Skeleton className="h-48" />
        ) : isError ? (
          <div className="rounded-[18px] nb-border bg-[#FF5C5C]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">{error?.message || 'Failed to load users.'}</span>
            <Button size="sm" variant="secondary" onClick={() => refetch()}>Retry</Button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={data?.items || []}
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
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
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        title="Create User"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpenCreate(false)}>Cancel</Button>
            <Button loading={createMut.isPending} onClick={() => { setErrMsg(''); createMut.mutate(); }}>Create</Button>
          </>
        }
      >
        <div className="space-y-3">
          {errMsg && <p className="text-xs font-bold text-[#D62828]">{errMsg}</p>}
          <TextField label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} error={fields.fullName} />
          <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={fields.email} />
          <TextField label="Mobile (10 digits)" value={mobile} onChange={(e) => setMobile(e.target.value)} error={fields.mobile} />
          <Select
            label="Role"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            options={[
              { value: 'ADMIN', label: 'Admin' },
              { value: 'UNDERWRITER', label: 'Underwriter' },
              { value: 'CASHIER', label: 'Cashier' },
              { value: 'CLAIMS_OFFICER', label: 'Claims Officer' },
              { value: 'AGENT', label: 'Agent' },
              { value: 'CUSTOMER', label: 'Customer' },
            ]}
          />
          <TextField
            label="Password"
            type={showPwd ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fields.password}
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
