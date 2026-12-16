'use client';

export function Select({ label, options = [], error, hint, className = '', id, children, ...props }) {
  const inputId = id || props.name;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-bold">
          {label}
        </label>
      )}
      <select
        id={inputId}
        className={`w-full min-h-[48px] rounded-[16px] nb-border bg-white px-3.5 py-2.5 text-base outline-none focus:ring-2 focus:ring-[#2B4EFF] ${
          error ? 'border-[#FF5C5C] bg-[#FFF5F5]' : ''
        }`}
        {...props}
      >
        {children ||
          options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
      </select>
      {hint && !error && <span className="text-xs text-black/65">{hint}</span>}
      {error && <span className="text-xs font-semibold text-[#D62828]">{error}</span>}
    </div>
  );
}
