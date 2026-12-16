export function Card({ children, className = '', title, subtitle, action, tone = 'surface' }) {
  const tones = {
    surface: 'bg-white',
    paper: 'bg-[#EEF3FF]',
    mint: 'bg-[#2EE6A6]',
    marigold: 'bg-[#FFC229]',
    lilac: 'bg-[#BBA6FF]',
    coral: 'bg-[#FF5C5C]',
  };

  return (
    <section className={`min-w-0 rounded-[24px] nb-border nb-shadow p-4 sm:p-5 ${tones[tone] || tones.surface} ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {title && <h2 className="font-display text-lg sm:text-xl font-bold leading-tight break-words">{title}</h2>}
            {subtitle && <p className="mt-1 text-sm text-black/70 break-words">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0 max-w-full">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
