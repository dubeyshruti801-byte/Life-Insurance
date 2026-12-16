'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MoreHorizontal } from 'lucide-react';

export function BottomNav({ items = [], onMoreClick }) {
  const pathname = usePathname();
  const primary = items.slice(0, 4);
  const activeHref = items
    .filter((item) => pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 flex sm:hidden items-center justify-around gap-1 border-t-3 border-black bg-white px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
      {primary.map((item) => {
        const active = item.href === activeHref;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex min-h-[48px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[14px] px-1 text-[11px] font-bold ${
              active ? 'bg-[#FFC229] nb-border' : ''
            }`}
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" />}
            <span className="truncate max-w-full">{item.label}</span>
          </Link>
        );
      })}
      {items.length > 4 && (
        <button
          type="button"
          onClick={onMoreClick}
          className="flex min-h-[48px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[14px] px-1 text-[11px] font-bold cursor-pointer"
        >
          <MoreHorizontal className="h-4 w-4 shrink-0" />
          <span className="truncate max-w-full">More</span>
        </button>
      )}
    </nav>
  );
}
