import { StarRating } from "@/components/store/star-rating";
import type { ReviewData, ReviewSummary } from "@/lib/products";
import { formatDate } from "@/lib/utils";

interface ProductReviewsProps {
  summary: ReviewSummary;
  reviews: readonly ReviewData[];
}

/** Display-only: shows the rating breakdown and the latest reviews. Renders nothing without reviews. */
export function ProductReviews({ summary, reviews }: ProductReviewsProps) {
  if (summary.count === 0) return null;

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="mt-20 scroll-mt-28">
      <h2 id="reviews-heading" className="font-display text-3xl">
        Reviews
      </h2>

      <div className="mt-8 grid gap-10 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-16">
        <div>
          <p className="font-display text-6xl leading-none">{summary.average.toFixed(1)}</p>
          <StarRating rating={summary.average} count={summary.count} className="mt-3" />
          <p className="mt-2 text-sm text-candle-muted">
            Based on {summary.count} {summary.count === 1 ? "review" : "reviews"}
          </p>

          <ul className="mt-6 space-y-2" aria-label="Reviews by star rating">
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const count = summary.distribution[star];
              const percent = summary.count > 0 ? (count / summary.count) * 100 : 0;
              return (
                <li key={star} className="flex items-center gap-3 text-sm">
                  <span className="w-12 text-candle-muted">{star} star</span>
                  <span className="h-1.5 flex-1 bg-candle-surface-hover" aria-hidden="true">
                    <span className="block h-full bg-candle-accent" style={{ width: `${percent}%` }} />
                  </span>
                  <span className="w-6 text-right tabular-nums text-candle-muted">{count}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <ul className="divide-y divide-candle-border">
          {reviews.map((review) => (
            <li key={review.id} className="py-6 first:pt-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StarRating rating={review.rating} />
                <time dateTime={review.createdAt} className="text-sm text-candle-muted">
                  {formatDate(review.createdAt)}
                </time>
              </div>
              <p className="mt-3 leading-relaxed">{review.comment}</p>
              <p className="mt-3 text-sm text-candle-muted">{review.authorName}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
