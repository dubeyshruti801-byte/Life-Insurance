'use client';
import { useParams, usePathname } from 'next/navigation';
import { policyTabs } from '@/config/navigation';
import { Tabs } from '@/components/ui';
import { usePortalUser } from '../../layout';

export default function PolicyLayout({ children }) {
  const { id } = useParams();
  const pathname = usePathname();
  const { user } = usePortalUser();

  const tabs = policyTabs(id, user?.role);
  const activeKey = pathname.split('/').pop() || 'overview';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Policy #{id}</h1>
      </div>
      <Tabs items={tabs} activeKey={activeKey} />
      {children}
    </div>
  );
}
