'use client';
import { Calendar, LogOut, KeyRound, Menu } from 'lucide-react';
import { DropdownMenu } from './dropdownMenu';
import { useRouter } from 'next/navigation';
import { formatDate } from '@/lib/format';

export function Navbar({ user, businessDate, onMenuClick, onLogout }) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 sm:gap-3 border-b-3 border-black bg-white px-3 sm:px-4 lg:px-6">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open menu"
          className="inline-flex lg:hidden h-11 w-11 shrink-0 items-center justify-center rounded-[14px] nb-border bg-[#EEF3FF] cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full nb-border bg-[#FFC229] font-display text-sm font-extrabold">
            LI
          </span>
          <span className="font-display text-lg font-extrabold hidden sm:inline">LifeGuard</span>
          {user?.role && (
            <span className="rounded-full nb-border bg-[#EEF3FF] px-2 sm:px-2.5 py-0.5 text-[11px] sm:text-xs font-bold max-w-[92px] sm:max-w-none truncate">
              {user.role.replaceAll('_', ' ')}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
        {businessDate && (
          <div className="hidden md:inline-flex items-center gap-1.5 rounded-full nb-border bg-[#EEF3FF] px-3 py-1 text-xs font-bold">
            <Calendar className="h-3.5 w-3.5" />
            <span>Business Date: {formatDate(businessDate)}</span>
          </div>
        )}
        {user && (
          <DropdownMenu
            trigger={<span className="max-w-[78px] sm:max-w-[160px] truncate">{user.fullName}</span>}
            items={[
              {
                label: 'Change password',
                icon: KeyRound,
                onClick: () => router.push('/changePassword'),
              },
              {
                label: 'Sign out',
                icon: LogOut,
                onClick: onLogout,
              },
            ]}
          />
        )}
      </div>
    </header>
  );
}
