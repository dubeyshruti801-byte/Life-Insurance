'use client';
import { motion } from 'motion/react';
import { StatusChip } from './statusChip';
import { formatDate } from '@/lib/format';

export function Timeline({ items = [] }) {
  if (!items.length) return null;

  return (
    <ol className="relative ml-3 border-l-3 border-black pl-6 space-y-5">
      {items.map((item, idx) => (
        <motion.li
          key={idx}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: Math.min(idx * 0.05, 0.25) }}
          className="relative"
        >
          <span className="absolute -left-[33.5px] top-1.5 inline-block h-4 w-4 rounded-full nb-border bg-[#FFC229]" />
          <div className="rounded-[20px] nb-border nb-shadow-sm bg-white p-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {item.fromStatus && (
                  <>
                    <StatusChip status={item.fromStatus} />
                    <span className="font-bold">→</span>
                  </>
                )}
                <StatusChip status={item.toStatus} />
              </div>
              <span className="text-xs font-semibold text-black/65 shrink-0">{formatDate(item.businessDate)}</span>
            </div>
            {item.reason && <p className="mt-2 text-sm font-medium break-words">{item.reason}</p>}
            {item.userName && <p className="mt-1 text-xs text-black/60">By {item.userName}</p>}
          </div>
        </motion.li>
      ))}
    </ol>
  );
}
