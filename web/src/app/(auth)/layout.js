import Link from 'next/link';

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#EEF3FF] flex flex-col">
      <header className="flex h-16 items-center justify-between border-b-3 border-black bg-white px-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full nb-border bg-[#FFC229] font-display text-sm font-extrabold">
            LI
          </span>
          <span className="font-display text-xl font-extrabold">LifeGuard</span>
        </Link>
        <div className="flex items-center gap-3 text-sm font-bold">
          <Link href="/login" className="hover:underline">
            Sign in
          </Link>
          <Link href="/register" className="rounded-full nb-border bg-[#FFC229] px-3.5 py-1.5">
            Request access
          </Link>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">{children}</main>
    </div>
  );
}
