'use client';

export function MoneyField({ label, error, hint, className = '', id, ...props }) {
  const inputId = id || props.name;
  return (
    <div className={`flex flex-col gap-1.5 min-w-0 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-bold break-words">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <span className="pointer-events-none absolute left-3.5 font-bold text-black/70">₹</span>
        <input
          id={inputId}
          type="number"
          inputMode="decimal"
          step="0.01"
          className={`w-full min-w-0 min-h-[48px] rounded-[16px] nb-border bg-white pl-8 pr-3.5 py-2.5 text-base tabular-money outline-none focus:ring-2 focus:ring-[#2B4EFF] ${
            error ? 'border-[#FF5C5C] bg-[#FFF5F5]' : ''
          }`}
          {...props}
        />
      </div>
      {hint && !error && <span className="text-xs text-black/65 break-words">{hint}</span>}
      {error && <span className="text-xs font-semibold text-[#D62828] break-words">{error}</span>}
    </div>
  );
}
