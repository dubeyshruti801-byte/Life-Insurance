import { ScrollToTop } from '@/components/ui';

export default function PublicLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#EEF3FF]">
      {children}
      <ScrollToTop />
    </div>
  );
}
