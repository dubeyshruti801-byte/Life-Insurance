'use client';
import { useState } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { formatINR } from '@/lib/format';

export function Breakdown({ title = 'Show calculation working', steps = [], totalLabel, totalAmount }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-[18px] nb-border bg-[#EEF3FF] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-bold cursor-pointer"
      >
        <span className="inline-flex items-center gap-2">
          <Info className="h-4 w-4" />
          {title}
        </span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t-2 border-black bg-white px-4 py-3 text-sm space-y-2">
          {steps.map((s, idx) => (
            <div key={idx} className="flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold">{s.label}</div>
                {s.rule && <div className="text-xs text-black/60">{s.rule}</div>}
              </div>
              <div className="font-bold tabular-money shrink-0">
                {s.isMoney === false ? s.value : formatINR(s.value)}
              </div>
            </div>
          ))}
          {totalLabel && (
            <div className="flex items-center justify-between border-t-2 border-black pt-2 font-display text-base font-extrabold">
              <span>{totalLabel}</span>
              <span className="tabular-money">{formatINR(totalAmount)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
