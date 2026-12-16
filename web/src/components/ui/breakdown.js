'use client';
import { useState } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatINR } from '@/lib/format';

export function Breakdown({ title = 'Show calculation working', steps = [], totalLabel, totalAmount }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-[18px] nb-border bg-[#EEF3FF] overflow-hidden min-w-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-bold cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <Info className="h-4 w-4 shrink-0" />
          <span className="break-words">{title}</span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden border-t-2 border-black bg-white"
          >
            <div className="px-4 py-3 text-sm space-y-2">
              {steps.map((s, idx) => (
                <div key={idx} className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold break-words">{s.label}</div>
                    {s.rule && <div className="text-xs text-black/60 break-words">{s.rule}</div>}
                  </div>
                  <div className="font-bold tabular-money shrink-0 text-right">
                    {s.isMoney === false ? s.value : formatINR(s.value)}
                  </div>
                </div>
              ))}
              {totalLabel && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-black pt-2 font-display text-base font-extrabold">
                  <span>{totalLabel}</span>
                  <span className="tabular-money">{formatINR(totalAmount)}</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
