'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { formatINR } from '@/lib/format';

export function StatCard({ label, value, isMoney = false, href, icon: Icon, tone = 'surface', hint }) {
  const [display, setDisplay] = useState(typeof value === 'number' ? value : 0);
  const prevRef = useRef(0);

  useEffect(() => {
    if (typeof value !== 'number') return;
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(value);
      return;
    }
    const start = prevRef.current;
    const diff = value - start;
    const duration = 260;
    const t0 = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      setDisplay(start + diff * p);
      if (p < 1) raf = requestAnimationFrame(tick);
      else prevRef.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const tones = {
    surface: 'bg-white',
    paper: 'bg-[#EEF3FF]',
    mint: 'bg-[#2EE6A6]',
    marigold: 'bg-[#FFC229]',
    lilac: 'bg-[#BBA6FF]',
    coral: 'bg-[#FF5C5C]',
    cobalt: 'bg-[#2B4EFF] text-white',
  };

  const formatted =
    typeof value === 'number'
      ? isMoney
        ? formatINR(display)
        : Math.round(display).toLocaleString('en-IN')
      : value ?? '—';

  const body = (
    <div
      className={`min-w-0 rounded-[24px] nb-border nb-shadow p-4 sm:p-5 ${href ? 'nb-press cursor-pointer' : ''} ${
        tones[tone] || tones.surface
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-semibold opacity-80 min-w-0 break-words">{label}</span>
        {Icon && (
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full nb-border bg-white text-black">
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <div className={`mt-3 font-display text-xl sm:text-2xl xl:text-3xl font-extrabold break-words ${isMoney ? 'tabular-money' : ''}`}>
        {formatted}
      </div>
      {hint && <p className="mt-1 text-xs opacity-75 break-words">{hint}</p>}
    </div>
  );

  return href ? <Link href={href}>{body}</Link> : body;
}
