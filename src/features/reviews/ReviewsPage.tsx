import { useEffect, useState, useCallback } from 'react';
import { Star, MessageSquare } from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatDate, formatRelativeTime } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { SkeletonTable } from '../../components/feedback/Skeleton';
import { ErrorState, EmptyState } from '../../components/feedback/States';
import type { Review } from '../../types';
import '../../styles/module-page.css';

function StarRating({ rating }: { rating: number }) {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={14}
          fill={i <= rating ? '#B8860B' : 'transparent'}
          stroke={i <= rating ? '#B8860B' : 'var(--color-border)'}
        />
      ))}
    </div>
  );
}

export function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(endpoints.reviews.service);
      const data = res.data?.data || res.data || [];
      setReviews(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  // Compute average
  const avgRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.rating === star).length,
  }));

  return (
    <div>
      <PageHeader
        title="Customer Reviews"
        subtitle="Read-only view of customer feedback and ratings"
      />

      {loading ? (
        <Card padding="none"><SkeletonTable rows={5} cols={3} /></Card>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchReviews} />
      ) : reviews.length === 0 ? (
        <EmptyState
          title="No reviews yet"
          message="Customer reviews will appear here once they submit feedback"
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 24, alignItems: 'start' }}>
          {/* Rating Summary */}
          <Card>
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <div style={{ fontSize: 48, fontWeight: 700, color: 'var(--color-text-primary)' }}>
                {avgRating.toFixed(1)}
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 4 }}>
                <StarRating rating={Math.round(avgRating)} />
              </div>
              <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                {reviews.length} review{reviews.length !== 1 ? 's' : ''}
              </div>
            </div>

            {/* Distribution */}
            {ratingCounts.map(({ star, count }) => (
              <div key={star} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 12, width: 20, textAlign: 'right', color: 'var(--color-text-muted)' }}>{star}</span>
                <Star size={12} fill="#B8860B" stroke="#B8860B" />
                <div style={{ flex: 1, height: 6, background: 'var(--color-border)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: `${reviews.length > 0 ? (count / reviews.length) * 100 : 0}%`, height: '100%', background: '#B8860B', borderRadius: 3 }} />
                </div>
                <span style={{ fontSize: 12, width: 24, color: 'var(--color-text-muted)' }}>{count}</span>
              </div>
            ))}
          </Card>

          {/* Reviews Feed */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {reviews.map((review) => (
              <Card key={review.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 14, color: 'var(--color-text-primary)' }}>
                      {review.user?.fullName || 'Anonymous'}
                    </div>
                    <StarRating rating={review.rating} />
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                    {formatRelativeTime(review.createdAt)}
                  </span>
                </div>
                {review.comment && (
                  <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.5, margin: 0 }}>
                    {review.comment}
                  </p>
                )}
                {review.menuItem && (
                  <div style={{ marginTop: 8 }}>
                    <Badge variant="default" size="sm">
                      {review.menuItem.name}
                    </Badge>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
