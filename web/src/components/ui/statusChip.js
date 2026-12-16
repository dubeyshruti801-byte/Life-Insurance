import { STATUS_COLORS } from '@/lib/format';

export function StatusChip({ status, label, className = '' }) {
  const key = String(status || '').toUpperCase();
  const colorClass = STATUS_COLORS[key] || 'bg-white text-black';
  const text = label || key.replaceAll('_', ' ') || 'UNKNOWN';

  return (
    <span
      className={`inline-flex shrink-0 whitespace-nowrap items-center rounded-full nb-border px-3 py-1 text-xs font-bold uppercase tracking-wide ${colorClass} ${className}`}
    >
      {text}
    </span>
  );
}
