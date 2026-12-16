'use client';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export function Accordion({ items = [] }) {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div className="flex flex-col gap-3">
      {items.map((item, idx) => {
        const open = openIdx === idx;
        return (
          <div key={idx} className="rounded-[20px] nb-border nb-shadow-sm bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenIdx(open ? -1 : idx)}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left font-display text-base font-bold cursor-pointer"
            >
              <span>{item.title}</span>
              <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && <div className="border-t-2 border-black px-5 py-4 text-sm text-black/80">{item.content}</div>}
          </div>
        );
      })}
    </div>
  );
}
