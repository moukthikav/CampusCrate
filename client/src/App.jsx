import { useState } from 'react';

import { itemsApi } from './api/items.js';
import { BoardSkeleton, EmptyState, ErrorState } from './components/BoardStates.jsx';
import { Footer } from './components/Footer.jsx';
import { Header } from './components/Header.jsx';
import { Hero } from './components/Hero.jsx';
import { ItemCard } from './components/ItemCard.jsx';
import { ItemDetailModal } from './components/ItemDetailModal.jsx';
import { ItemFormModal } from './components/ItemFormModal.jsx';
import { Pagination } from './components/Pagination.jsx';
import { StatsBar } from './components/StatsBar.jsx';
import { Toasts } from './components/Toasts.jsx';
import { Toolbar } from './components/Toolbar.jsx';
import { DEFAULT_FILTERS } from './constants/items.js';
import { useBoard } from './hooks/useBoard.js';
import { useDebouncedValue } from './hooks/useDebouncedValue.js';
import { useToasts } from './hooks/useToasts.js';

const EMPTY_FORM_STATE = Object.freeze({ open: false, item: null, initialType: 'lost' });

function getActiveStatKey(filters) {
  if (filters.category || filters.q.trim()) return null;

  const key = `${filters.type}|${filters.status}`;
  const map = {
    'lost|open': 'openLost',
    'found|open': 'openFound',
    '|resolved': 'resolved',
    '|': 'total',
  };

  return map[key] ?? null;
}

/** Mirrors the subset of server-side list filtering needed to know whether an edited item still belongs in the current view. */
function itemMatchesFilters(item, filters, query) {
  if (filters.type && item.type !== filters.type) return false;
  if (filters.category && item.category !== filters.category) return false;
  if (filters.status && item.status !== filters.status) return false;

  const needle = query.trim().toLowerCase();
  if (needle) {
    const haystack = `${item.title} ${item.description} ${item.location}`.toLowerCase();
    if (!haystack.includes(needle)) return false;
  }

  return true;
}

function getResultText(items, meta, loading) {
  if (loading) return 'Loading reports…';
  if (meta.total === 0) return 'No reports to show';
  if (items.length === 0) return `No reports on page ${meta.page}`;

  const from = (meta.page - 1) * meta.limit + 1;
  const to = from + items.length - 1;
  const range = from === to ? `${from}` : `${from}–${to}`;

  return `Showing ${range} of ${meta.total} ${meta.total === 1 ? 'report' : 'reports'}`;
}

export default function App() {
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS });
  const [formState, setFormState] = useState(EMPTY_FORM_STATE);
  const [selectedItem, setSelectedItem] = useState(null);

  const debouncedQuery = useDebouncedValue(filters.q, 300);
  const { items, meta, stats, statsLoaded, loading, error, refresh } = useBoard(
    filters,
    debouncedQuery,
  );
  const { toasts, notify, dismissToast } = useToasts();

  const activeStatKey = getActiveStatKey(filters);
  const hasActiveFilters = Boolean(
    filters.q.trim() || filters.type || filters.category || filters.status || filters.sort !== 'newest',
  );

  /**
   * Re-fetch the board and counters after a mutation. When the item that was
   * just changed no longer belongs in the current view and it was the only
   * item on a later page, step back one page so the user never lands on an
   * empty page.
   */
  function refreshBoard({ removedFromView = false } = {}) {
    if (removedFromView && filters.page > 1 && items.length === 1) {
      setFilters((previous) => ({ ...previous, page: Math.max(1, previous.page - 1) }));
    }
    refresh();
  }

  function updateFilter(name, value) {
    setFilters((previous) => ({
      ...previous,
      [name]: value,
      ...(name === 'page' ? {} : { page: 1 }),
    }));
  }

  function clearFilters() {
    setFilters({ ...DEFAULT_FILTERS });
  }

  function scrollToBoard() {
    const board = document.getElementById('board');
    if (board && typeof board.scrollIntoView === 'function') {
      board.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function openReport(type) {
    const initialType =
      typeof type === 'string' && ['lost', 'found'].includes(type)
        ? type
        : filters.type === 'found'
          ? 'found'
          : 'lost';

    setSelectedItem(null);
    setFormState({ open: true, item: null, initialType });
  }

  function closeForm() {
    setFormState(EMPTY_FORM_STATE);
  }

  function browseFoundItems() {
    setFilters({ ...DEFAULT_FILTERS, type: 'found', status: 'open' });
    scrollToBoard();
  }

  function handleStatSelect(key, preset) {
    if (activeStatKey === key) {
      clearFilters();
      return;
    }

    setFilters({ ...DEFAULT_FILTERS, type: preset.type, status: preset.status });
  }

  async function handleSave(payload, existingItem) {
    if (existingItem) {
      const updated = await itemsApi.update(existingItem._id, payload);
      closeForm();
      refreshBoard({
        removedFromView: !itemMatchesFilters(updated, filters, debouncedQuery),
      });
      notify(`${updated.ref} was updated.`);
      return;
    }

    const created = await itemsApi.create(payload);
    // Jump back to the unfiltered first page so the new report is visible.
    setFilters({ ...DEFAULT_FILTERS });
    closeForm();
    refresh();
    notify(`${created.ref} is now live on the board.`);
  }

  function handleEditFromDetail(item) {
    setSelectedItem(null);
    setFormState({ open: true, item, initialType: item.type });
  }

  async function handleToggleStatus(item) {
    const nextStatus = item.status === 'resolved' ? 'open' : 'resolved';
    const updated = await itemsApi.update(item._id, { status: nextStatus });

    setSelectedItem(updated);
    refreshBoard({ removedFromView: !itemMatchesFilters(updated, filters, debouncedQuery) });
    notify(
      nextStatus === 'resolved'
        ? `${updated.ref} was marked as resolved. Nice work!`
        : `${updated.ref} is back on the open board.`,
    );
  }

  async function handleDelete(item) {
    await itemsApi.remove(item._id);
    setSelectedItem(null);
    refreshBoard({ removedFromView: true });
    notify(`${item.ref} was removed from the board.`);
  }

  function handleCopyError() {
    notify("Couldn't copy automatically. Select the email address instead.", 'error');
  }

  const resultText = getResultText(items, meta, loading);

  return (
    <div className="app" id="top">
      <Header onReport={openReport} />

      <main>
        <Hero onReport={openReport} onBrowseFound={browseFoundItems} />

        <StatsBar
          stats={stats}
          loaded={statsLoaded}
          activeKey={activeStatKey}
          onSelect={handleStatSelect}
        />

        <section className="board-section" id="board" aria-labelledby="board-heading">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="eyebrow eyebrow--compact">Live from campus</p>
                <h2 id="board-heading">The community board</h2>
              </div>
              <p className="section-heading__note">
                See something that&apos;s yours? Open the report and email the person who posted
                it.
              </p>
            </div>

            <Toolbar
              filters={filters}
              resultText={resultText}
              onFilterChange={updateFilter}
              onClearFilters={clearFilters}
            />

            <div aria-busy={loading}>
              {error ? (
                <ErrorState message={error.message} onRetry={refresh} />
              ) : loading ? (
                <BoardSkeleton />
              ) : items.length === 0 ? (
                <EmptyState
                  hasFilters={hasActiveFilters}
                  onClearFilters={clearFilters}
                  onReport={openReport}
                />
              ) : (
                <div className="item-grid">
                  {items.map((item) => (
                    <ItemCard key={item._id} item={item} onView={setSelectedItem} />
                  ))}
                </div>
              )}
            </div>

            {!error && !loading ? (
              <Pagination meta={meta} onPageChange={(page) => updateFilter('page', page)} />
            ) : null}
          </div>
        </section>
      </main>

      <Footer onReport={openReport} />

      {formState.open ? (
        <ItemFormModal
          key={formState.item?._id ?? 'new-item'}
          item={formState.item}
          initialType={formState.initialType}
          onClose={closeForm}
          onSubmit={handleSave}
        />
      ) : null}

      {selectedItem ? (
        <ItemDetailModal
          key={selectedItem._id}
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onEdit={handleEditFromDetail}
          onToggleStatus={handleToggleStatus}
          onDelete={handleDelete}
          onCopyError={handleCopyError}
        />
      ) : null}

      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
