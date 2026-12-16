import { Bricolage_Grotesque, Figtree } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
  weight: ['600', '700', '800'],
});

const figtree = Figtree({
  subsets: ['latin'],
  variable: '--font-figtree',
  weight: ['400', '500', '600', '700'],
});

export const metadata = {
  title: 'LifeGuard — Policy Lifecycle System',
  description: 'End-to-end life insurance policy lifecycle platform',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${figtree.variable}`}>
      <body className="min-h-screen bg-[#EEF3FF] text-black antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
