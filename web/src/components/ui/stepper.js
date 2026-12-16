import { Check } from 'lucide-react';

export function Stepper({ steps = [], currentStep = 0 }) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-4">
      {steps.map((label, idx) => {
        const done = idx < currentStep;
        const active = idx === currentStep;
        return (
          <div key={label} className="flex items-center gap-2">
            <span
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full nb-border text-sm font-bold ${
                done ? 'bg-[#2EE6A6]' : active ? 'bg-[#FFC229]' : 'bg-white'
              }`}
            >
              {done ? <Check className="h-4 w-4" /> : idx + 1}
            </span>
            <span className={`text-sm font-bold ${active ? 'text-black' : 'text-black/65'}`}>{label}</span>
          </div>
        );
      })}
    </div>
  );
}
