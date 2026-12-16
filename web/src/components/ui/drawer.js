'use client';
import { useEffect } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export function Drawer({ open, onClose, title, children, side = 'left' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex bg-black/45"
        >
          {side === 'right' && <div className="flex-1" onClick={onClose} />}
          <motion.div
            initial={{ x: side === 'right' ? '100%' : '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: side === 'right' ? '100%' : '-100%' }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="h-full w-80 max-w-[85vw] nb-border bg-white p-5 overflow-y-auto pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="font-display text-lg font-bold truncate">{title}</span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full nb-border bg-[#EEF3FF] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </motion.div>
          {side === 'left' && <div className="flex-1" onClick={onClose} />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
