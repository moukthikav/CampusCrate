import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';

import { CATEGORY_OPTIONS, SORT_OPTIONS } from '../constants/items.js';

const TYPE_TABS = [
  { value: '', label: 'All items' },
  { value: 'lost', label: 'Lost' },
  { value: 'found', label: 'Found' },
];

export function Toolbar({ filters, resultText, onFilterChange, onClearFilters }) {
  const hasActiveFilters = Boolean(
    filters.q.trim() || filters.type || filters.status || filters.category || filters.sort !== 'newest',
  );

  return (
    <div className="toolbar" role="search" aria-label="Search and filter reports">
      <div className="toolbar__top">
        <label className="search-field">
          <span className="sr-only">Search reports</span>
          <Search className="search-field__icon" size={19} aria-hidden="true" />
          <input
            type="search"
            name="q"
            value={filters.q}
            onChange={(event) => onFilterChange('q', event.target.value)}
            placeholder="Search by item, place, or keyword…"
            maxLength={60}
            autoComplete="off"
          />
          {filters.q ? (
            <button
              type="button"
              className="search-field__clear"
              aria-label="Clear search text"
              onClick={() => onFilterChange('q', '')}
            >
              <X size={16} aria-hidden="true" />
            </button>
          ) : null}
        </label>

        <div className="toolbar__sort">
          <label htmlFor="sort-select">Sort by</label>
          <select
            id="sort-select"
            value={filters.sort}
            onChange={(event) => onFilterChange('sort', event.target.value)}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="toolbar__bottom">
        <div className="segmented" role="group" aria-label="Filter by report type">
          {TYPE_TABS.map((tab) => (
            <button
              key={tab.value || 'all'}
              type="button"
              className={`segmented__button${filters.type === tab.value ? ' is-active' : ''}`}
              aria-pressed={filters.type === tab.value}
              onClick={() => onFilterChange('type', tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="toolbar__filters">
          <span className="toolbar__filters-icon" aria-hidden="true">
            <SlidersHorizontal size={16} />
          </span>

          <label className="sr-only" htmlFor="category-filter">
            Filter by category
          </label>
          <select
            id="category-filter"
            value={filters.category}
            onChange={(event) => onFilterChange('category', event.target.value)}
          >
            <option value="">All categories</option>
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.value}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="status-filter">
            Filter by status
          </label>
          <select
            id="status-filter"
            value={filters.status}
            onChange={(event) => onFilterChange('status', event.target.value)}
          >
            <option value="">Any status</option>
            <option value="open">Open</option>
            <option value="resolved">Resolved</option>
          </select>

          {hasActiveFilters ? (
            <button type="button" className="toolbar__clear" onClick={onClearFilters}>
              <RotateCcw size={15} aria-hidden="true" />
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      <p className="toolbar__result" aria-live="polite">
        {resultText}
      </p>
    </div>
  );
}
