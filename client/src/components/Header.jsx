import { PackageSearch, Plus } from 'lucide-react';

export function Header({ onReport }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="#top" aria-label="CampusCrate home">
          <span className="brand-mark" aria-hidden="true">
            <PackageSearch size={22} strokeWidth={2.2} />
          </span>
          <span className="brand-text">
            <span className="brand-name">CampusCrate</span>
            <span className="brand-tagline">Campus lost &amp; found</span>
          </span>
        </a>

        <nav className="header-nav" aria-label="Primary">
          <a className="header-link" href="#board">
            Browse board
          </a>
          <button type="button" className="button button--primary button--small" onClick={onReport}>
            <Plus size={17} aria-hidden="true" />
            Report an item
          </button>
        </nav>
      </div>
    </header>
  );
}
