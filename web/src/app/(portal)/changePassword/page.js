'use client';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, TextField, useToast } from '@/components/ui';

export default function ChangePasswordPage() {
  const { push } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch('/auth/changePassword', {
        method: 'POST',
        body: { currentPassword, newPassword },
      }),
    onSuccess: () => {
      push('Password updated successfully.', 'mint');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    },
    onError: (err) => {
      setError(err.message || 'Could not update password.');
      setFields(err.fields || {});
    },
  });

  const onSubmit = (e) => {
    e.preventDefault();
    setError('');
    setFields({});
    if (newPassword !== confirmPassword) {
      setFields({ confirmPassword: 'Passwords do not match.' });
      return;
    }
    mutation.mutate();
  };

  return (
    <div className="max-w-md">
      <Card title="Change Password" subtitle="Use at least 8 characters with a letter and a number.">
        <form onSubmit={onSubmit} className="space-y-4">
          {error && <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{error}</div>}
          <TextField
            label="Current password"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            error={fields.currentPassword}
          />
          <TextField
            label="New password"
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            error={fields.newPassword}
          />
          <TextField
            label="Confirm new password"
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fields.confirmPassword}
          />
          <Button type="submit" loading={mutation.isPending} className="w-full">
            Update password
          </Button>
        </form>
      </Card>
    </div>
  );
}
