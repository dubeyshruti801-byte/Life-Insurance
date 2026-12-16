'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MoreHorizontal } from 'lucide-react';

export function BottomNav({ items = [], onMoreClick }) {
  const pathname = usePathname();
  const primary = items.slice(0, 4);

  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 flex sm:hidden items-center justify-around border-t-3 border-black bg-white px-2 py-1.5">
      {primary.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[14px] px-1 text-[11px] font-bold ${
              active ? 'bg-[#FFC229] nb-border' : ''
            }`}
          >
            {Icon && <Icon className="h-4 w-4" />}
            <span className="truncate max-w-[68px]">{item.label}</span>
          </Link>
        );
      })}
      {items.length > 4 && (
        <button
          type="button"
          onClick={onMoreClick}
          className="flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[14px] px-1 text-[11px] font-bold cursor-pointer"
        >
          <MoreHorizontal className="h-4 w-4" />
          <span>More</span>
        </button>
      )}
    </nav>
  );
}
