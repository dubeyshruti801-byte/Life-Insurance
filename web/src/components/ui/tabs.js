'use client';
import Link from 'next/link';

export function Tabs({ items = [], activeKey, onChange }) {
  return (
    <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
      {items.map((item) => {
        const active = item.key === activeKey;
        const cls = `inline-flex min-h-[42px] shrink-0 whitespace-nowrap items-center gap-2 rounded-full nb-border px-4 py-1.5 text-sm font-bold transition ${
          active ? 'bg-[#FFC229] nb-shadow-sm' : 'bg-white hover:bg-[#EEF3FF]'
        }`;

        if (item.href) {
          return (
            <Link key={item.key} href={item.href} className={cls}>
              {item.label}
            </Link>
          );
        }

        return (
          <button key={item.key} type="button" onClick={() => onChange?.(item.key)} className={`${cls} cursor-pointer`}>
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
