import {
  LayoutDashboard,
  Users,
  UserCheck,
  Shield,
  Clock,
  Calculator,
  FileText,
  FolderOpen,
  CalendarClock,
  Receipt,
  RefreshCw,
  Skull,
  Landmark,
  FileWarning,
  BarChart3,
  Home,
} from 'lucide-react';

export const NAVIGATION = {
  ADMIN: [
    { label: 'Home', href: '/admin', icon: Home },
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Reports', href: '/reports', icon: BarChart3 },
    { label: 'Plans', href: '/admin/plans', icon: Shield },
    { label: 'Users', href: '/admin/users', icon: Users },
    { label: 'Access Requests', href: '/admin/accessRequests', icon: UserCheck },
    { label: 'Time Machine', href: '/admin/timeMachine', icon: Clock },
    { label: 'Proposals', href: '/proposals', icon: FileText },
    { label: 'Policies', href: '/policies', icon: FolderOpen },
    { label: 'Due List', href: '/installments', icon: CalendarClock },
    { label: 'Receipts', href: '/receipts', icon: Receipt },
    { label: 'Revivals', href: '/revivals', icon: RefreshCw },
    { label: 'Surrenders', href: '/surrenders', icon: FileWarning },
    { label: 'Loans', href: '/loans', icon: Landmark },
    { label: 'Claims', href: '/claims', icon: Skull },
    { label: 'Quote', href: '/quote', icon: Calculator },
  ],
  UNDERWRITER: [
    { label: 'Home', href: '/underwriter', icon: Home },
    { label: 'Proposals', href: '/proposals', icon: FileText },
    { label: 'New Proposal', href: '/proposals/new', icon: FileText },
    { label: 'Revivals', href: '/revivals', icon: RefreshCw },
    { label: 'Policies', href: '/policies', icon: FolderOpen },
    { label: 'Due List', href: '/installments', icon: CalendarClock },
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Reports', href: '/reports', icon: BarChart3 },
    { label: 'Quote', href: '/quote', icon: Calculator },
  ],
  CASHIER: [
    { label: 'Home', href: '/cashier', icon: Home },
    { label: 'Record Payment', href: '/receipts/new', icon: Receipt },
    { label: 'Receipts', href: '/receipts', icon: Receipt },
    { label: 'Due List', href: '/installments', icon: CalendarClock },
    { label: 'Proposals', href: '/proposals', icon: FileText },
    { label: 'Revivals', href: '/revivals', icon: RefreshCw },
    { label: 'Policies', href: '/policies', icon: FolderOpen },
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Reports', href: '/reports', icon: BarChart3 },
    { label: 'Quote', href: '/quote', icon: Calculator },
  ],
  CLAIMS_OFFICER: [
    { label: 'Home', href: '/claimsOfficer', icon: Home },
    { label: 'Claims', href: '/claims', icon: Skull },
    { label: 'New Claim', href: '/claims/new', icon: Skull },
    { label: 'Surrenders', href: '/surrenders', icon: FileWarning },
    { label: 'Loans', href: '/loans', icon: Landmark },
    { label: 'Policies', href: '/policies', icon: FolderOpen },
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Reports', href: '/reports', icon: BarChart3 },
    { label: 'Quote', href: '/quote', icon: Calculator },
  ],
  AGENT: [
    { label: 'Home', href: '/agent', icon: Home },
    { label: 'Proposals', href: '/proposals', icon: FileText },
    { label: 'New Proposal', href: '/proposals/new', icon: FileText },
    { label: 'Policies', href: '/policies', icon: FolderOpen },
    { label: 'Due List', href: '/installments', icon: CalendarClock },
    { label: 'Record Payment', href: '/receipts/new', icon: Receipt },
    { label: 'Receipts', href: '/receipts', icon: Receipt },
    { label: 'Claims', href: '/claims', icon: Skull },
    { label: 'Reports', href: '/reports', icon: BarChart3 },
    { label: 'Quote', href: '/quote', icon: Calculator },
  ],
  CUSTOMER: [
    { label: 'Home', href: '/customer', icon: Home },
    { label: 'My Policies', href: '/policies', icon: FolderOpen },
    { label: 'Due List', href: '/installments', icon: CalendarClock },
    { label: 'Receipts', href: '/receipts', icon: Receipt },
    { label: 'Quote', href: '/quote', icon: Calculator },
  ],
};

export function policyTabs(policyId, role) {
  const base = `/policies/${policyId}`;
  const tabs = [
    { key: 'overview', label: 'Overview', href: `${base}/overview` },
    { key: 'schedule', label: 'Schedule', href: `${base}/schedule` },
    { key: 'receipts', label: 'Receipts', href: `${base}/receipts` },
    { key: 'timeline', label: 'Timeline', href: `${base}/timeline` },
    { key: 'revival', label: 'Revival', href: `${base}/revival` },
    { key: 'maturity', label: 'Maturity', href: `${base}/maturity` },
    { key: 'surrender', label: 'Surrender', href: `${base}/surrender` },
    { key: 'loan', label: 'Loan', href: `${base}/loan` },
  ];
  if (['ADMIN', 'CLAIMS_OFFICER', 'AGENT'].includes(role)) {
    tabs.push({ key: 'claim', label: 'Death Claim', href: `${base}/claim` });
  }
  return tabs;
}

const ROLE_PREFIX_RULES = [
  { prefix: '/admin', roles: ['ADMIN'] },
  { prefix: '/underwriter', roles: ['UNDERWRITER'] },
  { prefix: '/cashier', roles: ['CASHIER'] },
  { prefix: '/claimsOfficer', roles: ['CLAIMS_OFFICER'] },
  { prefix: '/agent', roles: ['AGENT'] },
  { prefix: '/customer', roles: ['CUSTOMER'] },
  { prefix: '/dashboard', roles: ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER'] },
  { prefix: '/reports', roles: ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER', 'AGENT'] },
  { prefix: '/proposals/new', roles: ['AGENT', 'UNDERWRITER'] },
  { prefix: '/proposals', roles: ['ADMIN', 'UNDERWRITER', 'CASHIER', 'AGENT'] },
  { prefix: '/receipts/new', roles: ['CASHIER', 'AGENT'] },
  { prefix: '/claims/new', roles: ['AGENT', 'CLAIMS_OFFICER'] },
  { prefix: '/claims', roles: ['ADMIN', 'CLAIMS_OFFICER', 'AGENT'] },
  { prefix: '/revivals', roles: ['ADMIN', 'UNDERWRITER', 'CASHIER', 'AGENT', 'CUSTOMER'] },
  { prefix: '/surrenders', roles: ['ADMIN', 'CLAIMS_OFFICER', 'AGENT', 'CUSTOMER'] },
  { prefix: '/loans', roles: ['ADMIN', 'CLAIMS_OFFICER', 'CASHIER', 'CUSTOMER'] },
  { prefix: '/installments', roles: ['ADMIN', 'UNDERWRITER', 'CASHIER', 'AGENT', 'CUSTOMER'] },
  { prefix: '/receipts', roles: ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER', 'AGENT', 'CUSTOMER'] },
  { prefix: '/policies', roles: ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER', 'AGENT', 'CUSTOMER'] },
  { prefix: '/quote', roles: ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER', 'AGENT', 'CUSTOMER'] },
  { prefix: '/changePassword', roles: ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER', 'AGENT', 'CUSTOMER'] },
];

export function canAccessPath(role, pathname) {
  if (!role || !pathname) return false;
  if (/^\/policies\/[^/]+\/claim/.test(pathname)) {
    return ['ADMIN', 'CLAIMS_OFFICER', 'AGENT'].includes(role);
  }
  const rule = ROLE_PREFIX_RULES.find(
    (r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`)
  );
  if (!rule) return true;
  return rule.roles.includes(role);
}
