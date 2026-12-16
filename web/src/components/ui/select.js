'use client';
import { ChevronDown } from 'lucide-react';

export function Select({ label, options = [], error, hint, className = '', id, children, ...props }) {
  const inputId = id || props.name;
  return (
    <div className={`flex flex-col gap-1.5 min-w-0 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-bold break-words">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <select
          id={inputId}
          className={`w-full min-w-0 min-h-[48px] appearance-none rounded-[16px] nb-border bg-white pl-3.5 pr-10 py-2.5 text-base font-medium outline-none focus:ring-2 focus:ring-[#2B4EFF] cursor-pointer ${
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
        <ChevronDown className="pointer-events-none absolute right-3.5 h-4 w-4 shrink-0 text-black" />
      </div>
      {hint && !error && <span className="text-xs text-black/65 break-words">{hint}</span>}
      {error && <span className="text-xs font-semibold text-[#D62828] break-words">{error}</span>}
    </div>
  );
}
