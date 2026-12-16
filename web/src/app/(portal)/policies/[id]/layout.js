'use client';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { policyTabs } from '@/config/navigation';
import { Button, StatusChip, Tabs } from '@/components/ui';
import { usePortalUser } from '../../layout';

export default function PolicyLayout({ children }) {
  const { id } = useParams();
  const pathname = usePathname();
  const { user } = usePortalUser();

  const { data: policy } = useQuery({
    queryKey: ['policies', id],
    queryFn: () => apiFetch(`/policies/${id}`),
    enabled: Boolean(id),
    retry: false,
  });

  const tabs = policyTabs(id, user?.role);
  const activeKey = pathname.split('/').pop() || 'overview';

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold break-words">
              {policy?.policyNumber || `Policy #${id}`}
            </h1>
            {policy?.status && <StatusChip status={policy.status} />}
          </div>
          {policy?.plan?.name && (
            <p className="mt-0.5 text-sm text-black/70 break-words">
              {policy.plan.name}{policy.proposer?.fullName ? ` · ${policy.proposer.fullName}` : ''}
            </p>
          )}
        </div>
        <Link href="/policies">
          <Button size="sm" variant="secondary">
            <ArrowLeft className="h-4 w-4" /> All policies
          </Button>
        </Link>
      </div>
      <Tabs items={tabs} activeKey={activeKey} />
      {children}
    </div>
  );
}
