'use client';

export function Toggle({ label, checked = false, onChange, description, className = '' }) {
  return (
    <label className={`flex cursor-pointer items-center justify-between gap-3 rounded-[16px] nb-border bg-white px-4 py-3 ${className}`}>
      <div>
        <div className="text-sm font-bold">{label}</div>
        {description && <div className="text-xs text-black/70">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange?.(!checked)}
        className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full nb-border transition-colors ${
          checked ? 'bg-[#2EE6A6]' : 'bg-[#EEF3FF]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full nb-border bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  );
}
