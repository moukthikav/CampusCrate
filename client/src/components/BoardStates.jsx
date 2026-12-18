import { AlertCircle, Inbox, Plus, RotateCcw } from 'lucide-react';

export function BoardSkeleton() {
  return (
    <div className="item-grid" aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="item-card item-card--skeleton">
          <div className="skeleton skeleton--tile" />
          <div className="skeleton skeleton--line skeleton--short" />
          <div className="skeleton skeleton--line skeleton--title" />
          <div className="skeleton skeleton--line" />
          <div className="skeleton skeleton--line" />
          <div className="skeleton skeleton--line skeleton--medium" />
          <div className="skeleton skeleton--footer" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state-card state-card--error" role="alert">
      <span className="state-card__icon" aria-hidden="true">
        <AlertCircle size={26} />
      </span>
      <h3>We couldn&apos;t load the board</h3>
      <p>{message || 'The server did not respond. Check your connection and try again.'}</p>
      <button type="button" className="button button--primary" onClick={onRetry}>
        <RotateCcw size={17} aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}

export function EmptyState({ hasFilters, onClearFilters, onReport }) {
  return (
    <div className="state-card">
      <span className="state-card__icon" aria-hidden="true">
        <Inbox size={28} />
      </span>
      <h3>{hasFilters ? 'No reports match those filters' : 'The board is empty — for now'}</h3>
      <p>
        {hasFilters
          ? 'Try a different keyword, category, or status. Sometimes a wider search finds the thing you lost.'
          : 'Be the first to post a lost or found item. It only takes a minute and could make someone’s day.'}
      </p>
      <div className="state-card__actions">
        {hasFilters ? (
          <button type="button" className="button button--secondary" onClick={onClearFilters}>
            <RotateCcw size={17} aria-hidden="true" />
            Clear filters
          </button>
        ) : null}
        <button type="button" className="button button--primary" onClick={onReport}>
          <Plus size={17} aria-hidden="true" />
          Report an item
        </button>
      </div>
    </div>
  );
}
