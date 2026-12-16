'use client';

export function RadioGroup({ label, name, options = [], value, onChange, error, className = '' }) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {label && <span className="text-sm font-bold">{label}</span>}
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const checked = value === opt.value;
          return (
            <label
              key={opt.value}
              className={`inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[16px] nb-border px-4 py-2 text-sm font-semibold transition ${
                checked ? 'bg-[#FFC229] nb-shadow-sm' : 'bg-white'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                onChange={() => onChange?.(opt.value)}
                className="accent-black"
              />
              <span>{opt.label}</span>
            </label>
          );
        })}
      </div>
      {error && <span className="text-xs font-semibold text-[#D62828]">{error}</span>}
    </div>
  );
}
