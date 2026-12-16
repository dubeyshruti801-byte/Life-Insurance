'use client';

export function TextArea({ label, error, hint, className = '', id, rows = 3, ...props }) {
  const inputId = id || props.name;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-bold">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        rows={rows}
        className={`w-full rounded-[16px] nb-border bg-white px-3.5 py-2.5 text-base outline-none focus:ring-2 focus:ring-[#2B4EFF] ${
          error ? 'border-[#FF5C5C] bg-[#FFF5F5]' : ''
        }`}
        {...props}
      />
      {hint && !error && <span className="text-xs text-black/65">{hint}</span>}
      {error && <span className="text-xs font-semibold text-[#D62828]">{error}</span>}
    </div>
  );
}
