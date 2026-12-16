'use client';
import { X } from 'lucide-react';

export function Drawer({ open, onClose, title, children, side = 'left' }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex bg-black/45">
      {side === 'right' && <div className="flex-1" onClick={onClose} />}
      <div className="h-full w-80 max-w-[85vw] nb-border bg-white p-5 overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <span className="font-display text-lg font-bold">{title}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full nb-border bg-[#EEF3FF] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
      {side === 'left' && <div className="flex-1" onClick={onClose} />}
    </div>
  );
}
