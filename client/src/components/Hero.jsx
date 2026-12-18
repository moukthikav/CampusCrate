import {
  ArrowRight,
  CheckCircle,
  KeyRound,
  Laptop,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';

export function Hero({ onReport, onBrowseFound }) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">
            <Sparkles size={15} aria-hidden="true" />
            Your campus community noticeboard
          </p>

          <h1 id="hero-title">
            Lost it on campus?
            <em>Let&apos;s get it back.</em>
          </h1>

          <p className="hero-lede">
            CampusCrate connects students who lose things with the people who find them. Post a
            report in under a minute, search the board, and mark it resolved once it&apos;s back
            where it belongs.
          </p>

          <div className="hero-actions">
            <button type="button" className="button button--primary button--large" onClick={onReport}>
              Report an item
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="button button--ghost button--large"
              onClick={onBrowseFound}
            >
              <Search size={18} aria-hidden="true" />
              Browse found items
            </button>
          </div>

          <ul className="hero-points">
            <li>
              <CheckCircle size={16} aria-hidden="true" />
              No account needed
            </li>
            <li>
              <CheckCircle size={16} aria-hidden="true" />
              Search by place or keyword
            </li>
            <li>
              <CheckCircle size={16} aria-hidden="true" />
              Resolve in one tap
            </li>
          </ul>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="hero-art__sun" />
          <div className="hero-art__grid" />

          <div className="pin-card pin-card--lost">
            <span className="pin-card__tape" />
            <div className="pin-card__top">
              <span className="pin-card__icon pin-card__icon--lost">
                <Laptop size={21} />
              </span>
              <span className="pin-card__tag pin-card__tag--lost">Lost</span>
            </div>
            <strong>Casio fx-991ES</strong>
            <span className="pin-card__meta">
              <MapPin size={13} />
              Exam Hall 2
            </span>
          </div>

          <div className="pin-card pin-card--found">
            <span className="pin-card__tape" />
            <div className="pin-card__top">
              <span className="pin-card__icon pin-card__icon--found">
                <KeyRound size={21} />
              </span>
              <span className="pin-card__tag pin-card__tag--found">Found</span>
            </div>
            <strong>Keys on a blue lanyard</strong>
            <span className="pin-card__meta">
              <MapPin size={13} />
              Parking Lot B
            </span>
          </div>

          <div className="hero-stamp">
            <span className="hero-stamp__small">CampusCrate</span>
            <span className="hero-stamp__main">Lost &amp; Found</span>
            <span className="hero-stamp__small">Pass it on</span>
          </div>
        </div>
      </div>
    </section>
  );
}
