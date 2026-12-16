import Link from 'next/link';
import { Card } from '@/components/ui';

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] nb-border nb-shadow bg-white px-6 py-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full nb-border bg-[#FFC229] font-display font-extrabold">
            LI
          </span>
          <span className="font-display text-2xl font-extrabold">LifeGuard</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/register"
            className="inline-flex min-h-[44px] items-center rounded-[16px] nb-border nb-shadow-sm nb-press bg-white px-4 py-2 text-sm font-bold"
          >
            Request access
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center rounded-[16px] nb-border nb-shadow-sm nb-press bg-[#2B4EFF] px-5 py-2 text-sm font-bold text-white"
          >
            Sign in
          </Link>
        </div>
      </header>

      <Card
        title="Life Insurance Policy Lifecycle System"
        subtitle="Phase 0 foundation is ready. Member 1 will build the full 3D landing experience here."
        tone="mint"
      >
        <p className="text-sm font-medium">
          Quote → Proposal → Approval → First receipt → Issue → Collection → Grace → Lapse/Paid-up → Revival → Loan/Surrender → Maturity/Claim.
        </p>
      </Card>
    </div>
  );
}
