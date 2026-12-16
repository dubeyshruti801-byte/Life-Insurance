'use client';
import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function ScrollToTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!show) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll to top"
      className="fixed right-4 bottom-20 sm:bottom-6 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full nb-border nb-shadow-sm nb-press bg-[#FFC229] cursor-pointer"
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}
