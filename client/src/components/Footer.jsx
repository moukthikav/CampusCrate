import { PackageSearch } from 'lucide-react';

export function Footer({ onReport }) {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <span className="brand-mark brand-mark--light" aria-hidden="true">
            <PackageSearch size={20} strokeWidth={2.2} />
          </span>
          <div>
            <strong>CampusCrate</strong>
            <p>Because good things deserve to find their way home.</p>
          </div>
        </div>

        <div className="site-footer__links">
          <a href="#board">Browse board</a>
          <button type="button" onClick={onReport}>
            Report an item
          </button>
        </div>

        <p className="site-footer__legal">
          Built with MongoDB, Express, React &amp; Node.js · {new Date().getFullYear()} CampusCrate
        </p>
      </div>
    </footer>
  );
}
