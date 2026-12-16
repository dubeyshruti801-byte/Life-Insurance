'use client';
import { createContext, useContext, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch, clearTabToken } from '@/lib/apiClient';
import { ROLE_HOME } from '@/lib/format';
import { canAccessPath, NAVIGATION } from '@/config/navigation';
import { BottomNav, Drawer, Navbar, ScrollToTop, Sidebar, Skeleton } from '@/components/ui';

const PortalContext = createContext({ user: null });

export function usePortalUser() {
  return useContext(PortalContext);
}

export default function PortalLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => apiFetch('/auth/me'),
  });

  const user = data?.user;

  const { data: sysData } = useQuery({
    queryKey: ['system', 'businessDate'],
    enabled: user?.role === 'ADMIN',
    queryFn: async () => {
      try {
        return await apiFetch('/system/businessDate', { skipAuthRedirect: true });
      } catch {
        return null;
      }
    },
  });

  const handleLogout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST', skipAuthRedirect: true });
    } catch {
      // ignore
    }
    clearTabToken();
    queryClient.clear();
    router.replace('/login');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#EEF3FF] p-6 space-y-4">
        <Skeleton className="h-14 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <Skeleton className="h-96 hidden lg:block" />
          <Skeleton className="h-96 lg:col-span-3" />
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="min-h-screen bg-[#EEF3FF] flex items-center justify-center p-6">
        <div className="rounded-[24px] nb-border nb-shadow bg-white p-6 text-center max-w-sm">
          <h2 className="font-display text-xl font-bold">Session required</h2>
          <p className="mt-2 text-sm text-black/75">Please sign in to access the portal.</p>
          <button
            type="button"
            onClick={() => router.replace('/login')}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[16px] nb-border nb-shadow-sm bg-[#2B4EFF] px-5 py-2 font-bold text-white cursor-pointer"
          >
            Go to sign in
          </button>
        </div>
      </div>
    );
  }

  const navItems = NAVIGATION[user.role] || [];
  const allowed = canAccessPath(user.role, pathname);

  return (
    <PortalContext.Provider value={{ user }}>
      <div className="min-h-screen bg-[#EEF3FF] flex flex-col">
        <Navbar user={user} businessDate={sysData?.businessDate} onMenuClick={() => setDrawerOpen(true)} onLogout={handleLogout} />

        <div className="flex flex-1">
          <aside className="hidden lg:block w-64 shrink-0 border-r-3 border-black bg-white p-4">
            <Sidebar items={navItems} />
          </aside>

          <main className="flex-1 min-w-0 p-3 sm:p-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-8">
            {allowed ? (
              children
            ) : (
              <div className="mx-auto max-w-md rounded-[24px] nb-border nb-shadow bg-white p-6 text-center space-y-3">
                <div className="inline-flex rounded-full nb-border bg-[#FF5C5C] px-3 py-1 text-xs font-extrabold uppercase">
                  403 Restricted
                </div>
                <h2 className="font-display text-2xl font-extrabold">Access Denied</h2>
                <p className="text-sm text-black/75">
                  Your role (<strong>{user.role.replaceAll('_', ' ')}</strong>) does not have permission to view{' '}
                  <code>{pathname}</code>.
                </p>
                <button
                  type="button"
                  onClick={() => router.replace(ROLE_HOME[user.role] || '/policies')}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[16px] nb-border nb-shadow-sm nb-press bg-[#2B4EFF] px-5 py-2 text-sm font-bold text-white cursor-pointer"
                >
                  Go to my workspace
                </button>
              </div>
            )}
          </main>
        </div>

        <BottomNav items={navItems} onMoreClick={() => setDrawerOpen(true)} />
        <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Menu">
          <Sidebar items={navItems} onNavigate={() => setDrawerOpen(false)} />
        </Drawer>
        <ScrollToTop />
      </div>
    </PortalContext.Provider>
  );
}
