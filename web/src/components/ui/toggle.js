'use client';

export function Toggle({ label, checked = false, onChange, description, className = '' }) {
  return (
    <label className={`flex cursor-pointer items-center justify-between gap-3 rounded-[16px] nb-border bg-white px-4 py-3 min-w-0 ${className}`}>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold break-words">{label}</div>
        {description && <div className="text-xs text-black/70 break-words">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange?.(!checked)}
        className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full nb-border p-0.5 transition-colors cursor-pointer ${
          checked ? 'bg-[#2EE6A6]' : 'bg-[#EEF3FF]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full border-2 border-black bg-white transition-transform duration-150 ${
            checked ? 'translate-x-6' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  );
}
