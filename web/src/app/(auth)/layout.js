import Link from 'next/link';

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#EEF3FF] flex flex-col">
      <header className="flex min-h-16 items-center justify-between gap-2 border-b-3 border-black bg-white px-3 sm:px-8">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full nb-border bg-[#FFC229] font-display text-sm font-extrabold">
            LI
          </span>
          <span className="font-display text-lg sm:text-xl font-extrabold truncate">LifeGuard</span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-bold shrink-0">
          <Link href="/login" className="hover:underline whitespace-nowrap px-1.5 py-1">
            Sign in
          </Link>
          <Link href="/register" className="rounded-full nb-border bg-[#FFC229] px-2.5 sm:px-3.5 py-1.5 whitespace-nowrap">
            Request access
          </Link>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center p-3 sm:p-8">{children}</main>
    </div>
  );
}
