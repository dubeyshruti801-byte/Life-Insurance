'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, DataTable, Modal, Select, Skeleton, StatusChip, TextField, useToast } from '@/components/ui';

export default function UsersPage() {
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [openCreate, setOpenCreate] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [newRole, setNewRole] = useState('AGENT');
  const [password, setPassword] = useState('Demo@1234');
  const [errMsg, setErrMsg] = useState('');

  const qs = new URLSearchParams();
  if (search) qs.set('search', search);
  if (role) qs.set('role', role);

  const { data, isLoading } = useQuery({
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
      setOpenCreate(false);
      setFullName('');
      setEmail('');
      setMobile('');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => setErrMsg(err.message || 'Could not create user.'),
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, isActive }) =>
      apiFetch(`/users/${id}`, { method: 'PATCH', body: { isActive } }),
    onSuccess: () => {
      push('User status updated.', 'mint');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const unlockMut = useMutation({
    mutationFn: (id) => apiFetch(`/users/${id}/unlock`, { method: 'PATCH' }),
    onSuccess: () => {
      push('User unlocked.', 'mint');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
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
        <Button onClick={() => setOpenCreate(true)}>Create user</Button>
      </div>

      <Card>
        <div className="max-w-xs mb-4">
          <Select
            label="Role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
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
        ) : (
          <DataTable columns={columns} rows={data?.items || []} search={search} onSearchChange={setSearch} />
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
          <TextField label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField label="Mobile (10 digits)" value={mobile} onChange={(e) => setMobile(e.target.value)} />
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
          <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
      </Modal>
    </div>
  );
}
