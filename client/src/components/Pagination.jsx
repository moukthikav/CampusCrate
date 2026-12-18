import { ChevronLeft, ChevronRight } from 'lucide-react';

function buildPageItems(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);

  if (currentPage <= 3) {
    [2, 3, 4].forEach((page) => pages.add(page));
  }
  if (currentPage >= totalPages - 2) {
    [totalPages - 1, totalPages - 2, totalPages - 3].forEach((page) => pages.add(page));
  }

  const sorted = [...pages].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b);
  const items = [];

  for (const page of sorted) {
    const previous = items.at(-1);
    if (typeof previous === 'number' && page - previous > 1) {
      items.push(`gap-${previous}`);
    }
    items.push(page);
  }

  return items;
}

export function Pagination({ meta, onPageChange }) {
  if (!meta || meta.totalPages <= 1) return null;

  const pageItems = buildPageItems(meta.page, meta.totalPages);

  return (
    <nav className="pagination" aria-label="Board pages">
      <button
        type="button"
        className="pagination__arrow"
        onClick={() => onPageChange(meta.page - 1)}
        disabled={!meta.hasPreviousPage}
        aria-label="Previous page"
      >
        <ChevronLeft size={18} aria-hidden="true" />
        <span>Previous</span>
      </button>

      <div className="pagination__pages">
        {pageItems.map((item) =>
          typeof item === 'number' ? (
            <button
              key={item}
              type="button"
              className={`pagination__page${item === meta.page ? ' is-active' : ''}`}
              onClick={() => onPageChange(item)}
              aria-label={`Go to page ${item}`}
              aria-current={item === meta.page ? 'page' : undefined}
            >
              {item}
            </button>
          ) : (
            <span key={item} className="pagination__gap" aria-hidden="true">
              …
            </span>
          ),
        )}
      </div>

      <button
        type="button"
        className="pagination__arrow"
        onClick={() => onPageChange(meta.page + 1)}
        disabled={!meta.hasNextPage}
        aria-label="Next page"
      >
        <span>Next</span>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </nav>
  );
}
