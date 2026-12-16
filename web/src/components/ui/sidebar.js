'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Sidebar({ items = [], onNavigate }) {
  const pathname = usePathname();
  const activeHref = items
    .filter((item) => pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav className="flex flex-col gap-1.5">
      {items.map((item) => {
        const active = item.href === activeHref;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex min-h-[44px] items-center gap-3 rounded-[16px] px-3.5 py-2 text-sm font-bold transition ${
              active
                ? 'nb-border nb-shadow-sm bg-[#FFC229] text-black'
                : 'border-3 border-transparent hover:bg-[#EEF3FF]'
            }`}
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" />}
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
