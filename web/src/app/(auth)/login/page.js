'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { apiFetch, setTabToken } from '@/lib/apiClient';
import { ROLE_HOME } from '@/lib/format';
import { Button, Card, TextField, useToast } from '@/components/ui';

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { push } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFields({});
    setLoading(true);
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: { email, password },
        skipAuthRedirect: true,
      });
      setTabToken(data.token);
      queryClient.clear();
      queryClient.setQueryData(['auth', 'me'], { user: data.user });
      push(`Welcome back, ${data.user.fullName}!`, 'mint');
      router.replace(ROLE_HOME[data.user.role] || '/policies');
    } catch (err) {
      setError(err.message || 'Sign in failed.');
      setFields(err.fields || {});
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Sign in to LifeGuard" subtitle="Use your portal credentials to continue" className="w-full max-w-md">
      <form onSubmit={onSubmit} className="space-y-4">
        {error && (
          <div className="rounded-[16px] nb-border bg-[#FF5C5C]/25 px-4 py-3 text-sm font-semibold">{error}</div>
        )}
        <TextField
          label="Email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@demo.in"
          error={fields.email}
        />
        <TextField
          label="Password"
          name="password"
          type={showPwd ? 'text' : 'password'}
          required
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
        <Button type="submit" loading={loading} className="w-full">
          Sign in
        </Button>
        <p className="text-center text-sm text-black/75">
          Need an account?{' '}
          <Link href="/register" className="font-bold text-[#2B4EFF] hover:underline">
            Request access
          </Link>
        </p>
      </form>
    </Card>
  );
}
