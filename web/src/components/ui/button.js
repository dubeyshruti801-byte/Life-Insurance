'use client';

const VARIANTS = {
  primary: 'bg-[#2B4EFF] text-white',
  secondary: 'bg-white text-black',
  accent: 'bg-[#FFC229] text-black',
  mint: 'bg-[#2EE6A6] text-black',
  danger: 'bg-[#FF5C5C] text-black',
  ghost: 'bg-transparent text-black border-transparent shadow-none',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-sm min-h-[38px]',
  md: 'px-4 py-2.5 text-base min-h-[48px]',
  lg: 'px-6 py-3 text-lg min-h-[52px]',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  disabled = false,
  type = 'button',
  ...props
}) {
  const isGhost = variant === 'ghost';
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-[16px] font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        isGhost ? '' : 'nb-border nb-shadow-sm nb-press'
      } ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  );
}
