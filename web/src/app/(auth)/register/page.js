'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { Button, Card, Select, TextArea, TextField, useToast } from '@/components/ui';

export default function RegisterPage() {
  const { push } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [requestedRole, setRequestedRole] = useState('CUSTOMER');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch('/accessRequests', {
        method: 'POST',
        body: { fullName, email, mobile, requestedRole, message },
        skipAuthRedirect: true,
      }),
    onSuccess: () => {
      push('Access request sent!', 'mint');
      setSubmitted(true);
    },
    onError: (err) => {
      setError(err.message || 'Could not submit request.');
      setFields(err.fields || {});
    },
  });

  if (submitted) {
    return (
      <Card title="Request Submitted" tone="mint" className="w-full max-w-md">
        <p className="text-sm font-medium">
          Your request for a <strong>{requestedRole}</strong> account has been sent to the system administrator. No account is active until approved.
        </p>
        <div className="mt-5">
          <Link href="/login">
            <Button className="w-full">Back to Sign in</Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card
      title="Request Portal Access"
      subtitle="Accounts are created by an administrator after reviewing your request."
      className="w-full max-w-md"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError('');
          setFields({});
          mutation.mutate();
        }}
        className="space-y-4"
      >
        {error && <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{error}</div>}
        <TextField label="Full Name" required value={fullName} onChange={(e) => setFullName(e.target.value)} error={fields.fullName} />
        <TextField label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={fields.email} />
        <TextField
          label="Mobile (10 digits)"
          required
          inputMode="numeric"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          error={fields.mobile}
        />
        <Select
          label="Requested Role"
          value={requestedRole}
          onChange={(e) => setRequestedRole(e.target.value)}
          options={[
            { value: 'CUSTOMER', label: 'Customer (Policyholder)' },
            { value: 'AGENT', label: 'Agent' },
          ]}
        />
        <TextArea label="Message (optional)" value={message} onChange={(e) => setMessage(e.target.value)} error={fields.message} />
        <Button type="submit" loading={mutation.isPending} className="w-full">
          Submit access request
        </Button>
        <p className="text-center text-sm text-black/75">
          Already have an account?{' '}
          <Link href="/login" className="font-bold text-[#2B4EFF] hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </Card>
  );
}
