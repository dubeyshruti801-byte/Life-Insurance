import { StatusChip } from './statusChip';
import { formatDate } from '@/lib/format';

export function Timeline({ items = [] }) {
  if (!items.length) return null;

  return (
    <ol className="relative ml-3 border-l-3 border-black pl-6 space-y-5">
      {items.map((item, idx) => (
        <li key={idx} className="relative">
          <span className="absolute -left-[35px] top-1 inline-block h-4 w-4 rounded-full nb-border bg-[#FFC229]" />
          <div className="rounded-[20px] nb-border nb-shadow-sm bg-white p-4">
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
              <span className="text-xs font-semibold text-black/65">{formatDate(item.businessDate)}</span>
            </div>
            {item.reason && <p className="mt-2 text-sm font-medium">{item.reason}</p>}
            {item.userName && <p className="mt-1 text-xs text-black/60">By {item.userName}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
