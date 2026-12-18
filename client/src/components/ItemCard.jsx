import { ArrowRight, Calendar, Clock, MapPin } from 'lucide-react';

import { getCategoryMeta } from '../constants/items.js';
import { formatDate, formatRelative } from '../utils/format.js';

export function ItemCard({ item, onView }) {
  const category = getCategoryMeta(item.category);
  const CategoryIcon = category.icon;
  const isLost = item.type === 'lost';
  const isResolved = item.status === 'resolved';

  return (
    <article className={`item-card item-card--${item.type}${isResolved ? ' is-resolved' : ''}`}>
      <div className="item-card__top">
        <span className={`category-tile category-tile--${category.tone}`} aria-hidden="true">
          <CategoryIcon size={22} strokeWidth={2} />
        </span>

        <div className="item-card__badges">
          <span className={`type-badge type-badge--${item.type}`}>
            <span className="type-badge__dot" aria-hidden="true" />
            {isLost ? 'Lost' : 'Found'}
          </span>
          {isResolved ? <span className="status-badge">Resolved</span> : null}
        </div>
      </div>

      <p className="item-card__category">
        <span>{item.category}</span>
        <span className="item-card__dot" aria-hidden="true">
          ·
        </span>
        <span className="item-card__posted">
          <Clock size={13} aria-hidden="true" />
          {formatRelative(item.createdAt)}
        </span>
      </p>

      <h3 className="item-card__title">{item.title}</h3>
      <p className="item-card__description">{item.description}</p>

      <dl className="item-card__meta">
        <div>
          <dt>
            <MapPin size={15} aria-hidden="true" />
            <span className="sr-only">Location</span>
          </dt>
          <dd>{item.location}</dd>
        </div>
        <div>
          <dt>
            <Calendar size={15} aria-hidden="true" />
            <span className="sr-only">{isLost ? 'Date lost' : 'Date found'}</span>
          </dt>
          <dd>
            {isLost ? 'Lost on' : 'Found on'} {formatDate(item.occurredAt)}
          </dd>
        </div>
      </dl>

      <div className="item-card__footer">
        <span className="item-card__ref" title="Reference code">
          {item.ref}
        </span>
        <button
          type="button"
          className="text-link"
          onClick={() => onView(item)}
          aria-label={`View details for ${item.title}`}
        >
          View details
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
