'use client';

export function TextField({ label, error, hint, rightSlot = null, className = '', id, ...props }) {
  const inputId = id || props.name;
  return (
    <div className={`flex flex-col gap-1.5 min-w-0 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-bold break-words">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <input
          id={inputId}
          className={`w-full min-w-0 min-h-[48px] rounded-[16px] nb-border bg-white px-3.5 py-2.5 text-base outline-none focus:ring-2 focus:ring-[#2B4EFF] ${
            rightSlot ? 'pr-12' : ''
          } ${error ? 'border-[#FF5C5C] bg-[#FFF5F5]' : ''}`}
          {...props}
        />
        {rightSlot && (
          <div className="absolute right-2.5 flex items-center justify-center">
            {rightSlot}
          </div>
        )}
      </div>
      {hint && !error && <span className="text-xs text-black/65 break-words">{hint}</span>}
      {error && <span className="text-xs font-semibold text-[#D62828] break-words">{error}</span>}
    </div>
  );
}
