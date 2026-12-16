'use client';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/apiClient';
import { Card, EmptyState, Skeleton, Timeline } from '@/components/ui';

export default function PolicyTimelinePage() {
  const { id } = useParams();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['timeline', id],
    queryFn: () => apiFetch(`/timeline/${id}`),
  });

  if (isLoading) return <Skeleton className="h-64" />;

  if (isError) {
    const is501 = error?.status === 501;
    return (
      <EmptyState
        title={is501 ? 'Timeline API not available yet' : 'Could not load timeline'}
        description={
          is501
            ? 'This screen connects to Member 3’s /api/v1/timeline endpoint once merged.'
            : error?.message || 'Unable to load status history.'
        }
      />
    );
  }

  const items = data?.items || [];

  return (
    <Card title="Policy Status Timeline" subtitle="Every status transition with reason, business date, and actor">
      {!items.length ? (
        <EmptyState title="No status events yet" description="Status history will appear here." />
      ) : (
        <Timeline items={items} />
      )}
    </Card>
  );
}
