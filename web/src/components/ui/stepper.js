import { Check } from 'lucide-react';

export function Stepper({ steps = [], currentStep = 0 }) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      {steps.map((label, idx) => {
        const done = idx < currentStep;
        const active = idx === currentStep;
        return (
          <div key={label} className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full nb-border text-sm font-bold ${
                done ? 'bg-[#2EE6A6]' : active ? 'bg-[#FFC229]' : 'bg-white'
              }`}
            >
              {done ? <Check className="h-4 w-4" /> : idx + 1}
            </span>
            <span className={`text-sm font-bold break-words ${active ? 'text-black' : 'text-black/65'}`}>{label}</span>
            {idx < steps.length - 1 && (
              <span className="hidden sm:inline-block h-0.5 w-4 rounded-full bg-black/25" aria-hidden="true" />
            )}
          </div>
        );
      })}
    </div>
  );
}
