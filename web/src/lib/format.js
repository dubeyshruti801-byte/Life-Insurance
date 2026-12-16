export function formatINR(amount) {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  return String(dateStr).slice(0, 10);
}

export function maskPan(pan) {
  if (!pan || pan.length < 10) return pan || '—';
  return `${pan.slice(0, 2)}XXXXX${pan.slice(7)}`;
}

export const STATUS_COLORS = {
  IN_FORCE: 'bg-[#2EE6A6] text-black',
  APPROVED: 'bg-[#2EE6A6] text-black',
  PAID: 'bg-[#2EE6A6] text-black',
  COMPLETED: 'bg-[#2EE6A6] text-black',
  ISSUED: 'bg-[#2EE6A6] text-black',
  NONE: 'bg-[#2EE6A6] text-black',

  LAPSED: 'bg-[#FF5C5C] text-black',
  DECLINED: 'bg-[#FF5C5C] text-black',
  REJECTED: 'bg-[#FF5C5C] text-black',
  PAST_GRACE: 'bg-[#FF5C5C] text-black',

  PAID_UP: 'bg-[#BBA6FF] text-black',

  PENDING: 'bg-[#FFC229] text-black',
  REQUESTED: 'bg-[#FFC229] text-black',
  REGISTERED: 'bg-[#FFC229] text-black',
  DUE: 'bg-[#FFC229] text-black',
  IN_GRACE: 'bg-[#FFC229] text-black',

  SURRENDERED: 'bg-white text-black',
  FORECLOSED: 'bg-white text-black',
  MATURED: 'bg-white text-black',
  DEATHCLAIMED: 'bg-white text-black',
  CLOSED: 'bg-white text-black',
};

export const ROLE_HOME = {
  ADMIN: '/admin',
  UNDERWRITER: '/underwriter',
  CASHIER: '/cashier',
  CLAIMS_OFFICER: '/claimsOfficer',
  AGENT: '/agent',
  CUSTOMER: '/customer',
};
