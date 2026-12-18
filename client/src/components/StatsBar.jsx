import { CheckCircle, Inbox, Package, Search } from 'lucide-react';

const STAT_CARDS = [
  {
    key: 'openLost',
    label: 'Open lost reports',
    hint: 'Looking for their owner',
    icon: Search,
    tone: 'lost',
    preset: { type: 'lost', status: 'open' },
  },
  {
    key: 'openFound',
    label: 'Found & waiting',
    hint: 'Ready to be claimed',
    icon: Package,
    tone: 'found',
    preset: { type: 'found', status: 'open' },
  },
  {
    key: 'resolved',
    label: 'Reunited',
    hint: 'Successfully resolved',
    icon: CheckCircle,
    tone: 'resolved',
    preset: { type: '', status: 'resolved' },
  },
  {
    key: 'total',
    label: 'Total reports',
    hint: 'Everything on the board',
    icon: Inbox,
    tone: 'neutral',
    preset: { type: '', status: '' },
  },
];

export function StatsBar({ stats, loaded, activeKey, onSelect }) {
  return (
    <section className="stats-section" aria-label="Board statistics">
      <div className="container stats-grid">
        {STAT_CARDS.map((card) => {
          const Icon = card.icon;
          const isActive = activeKey === card.key;
          const value = loaded ? stats[card.key] : null;

          return (
            <button
              key={card.key}
              type="button"
              className={`stat-card stat-card--${card.tone}${isActive ? ' is-active' : ''}`}
              aria-pressed={isActive}
              onClick={() => onSelect(card.key, card.preset)}
            >
              <span className="stat-card__icon" aria-hidden="true">
                <Icon size={20} strokeWidth={2.1} />
              </span>
              <span className="stat-card__content">
                <span className="stat-card__value">
                  {value === null ? <span className="stat-card__placeholder">—</span> : value}
                </span>
                <span className="stat-card__label">{card.label}</span>
                <span className="stat-card__hint">{isActive ? 'Showing this view · click to reset' : card.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
