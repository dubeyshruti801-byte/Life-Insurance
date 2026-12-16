import { Inbox } from 'lucide-react';

export function EmptyState({ title = 'Nothing here yet', description = 'No records match your current view.', action, icon: Icon = Inbox }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[24px] nb-border bg-white p-10 text-center">
      <span className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-full nb-border bg-[#EEF3FF]">
        <Icon className="h-7 w-7" />
      </span>
      <h3 className="font-display text-lg font-bold">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-black/70">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
