'use client';
import { createContext, useCallback, useContext, useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((message, tone = 'mint') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const tones = {
    mint: 'bg-[#2EE6A6]',
    coral: 'bg-[#FF5C5C]',
    marigold: 'bg-[#FFC229]',
    surface: 'bg-white',
  };

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="fixed inset-x-3 sm:inset-x-auto sm:right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] sm:bottom-4 z-50 flex flex-col gap-2 sm:w-full sm:max-w-sm pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto flex items-center justify-between gap-3 rounded-[16px] nb-border nb-shadow-sm px-4 py-3 font-semibold ${
                tones[t.tone] || tones.surface
              }`}
            >
              <span className="text-sm min-w-0 break-words">{t.message}</span>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="shrink-0 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { push: () => {} };
  }
  return ctx;
}
