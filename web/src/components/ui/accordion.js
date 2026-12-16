'use client';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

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
              className="flex w-full items-center justify-between gap-3 px-4 sm:px-5 py-4 text-left font-display text-base font-bold cursor-pointer"
            >
              <span className="min-w-0 break-words">{item.title}</span>
              <ChevronDown className={`h-5 w-5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence initial={false}>
              {open && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="overflow-hidden border-t-2 border-black"
                >
                  <div className="px-4 sm:px-5 py-4 text-sm text-black/80 break-words">{item.content}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
