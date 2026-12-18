import { useCallback, useEffect, useState } from 'react';

import { itemsApi } from '../api/items.js';
import { PAGE_SIZE } from '../constants/items.js';

const EMPTY_STATS = Object.freeze({
  total: 0,
  open: 0,
  openLost: 0,
  openFound: 0,
  resolved: 0,
});

const INITIAL_META = Object.freeze({
  total: 0,
  page: 1,
  limit: PAGE_SIZE,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
});

const INITIAL_RESULT = Object.freeze({
  key: null,
  items: [],
  meta: INITIAL_META,
  error: null,
});

const INITIAL_STATS_RESULT = Object.freeze({
  stats: EMPTY_STATS,
  loaded: false,
});

function buildRequestKey({ type, category, status, sort, page, query, refreshIndex }) {
  return JSON.stringify([type, category, status, sort, page, query, refreshIndex]);
}

/**
 * Owns all server state for the board: the paginated/filtered list, dashboard
 * counters, loading and error flags. `refresh` re-fetches both after mutations.
 *
 * Loading is derived by comparing the key of the current query with the key of
 * the result that came back. That avoids setting state synchronously inside
 * effects, which would trigger an extra render on every filter change.
 */
export function useBoard(filters, debouncedQuery) {
  const { type, category, status, sort, page } = filters;
  const query = debouncedQuery.trim();

  const [refreshIndex, setRefreshIndex] = useState(0);
  const [result, setResult] = useState(INITIAL_RESULT);
  const [statsResult, setStatsResult] = useState(INITIAL_STATS_RESULT);

  const refresh = useCallback(() => {
    setRefreshIndex((index) => index + 1);
  }, []);

  const requestKey = buildRequestKey({ type, category, status, sort, page, query, refreshIndex });

  useEffect(() => {
    const controller = new AbortController();
    const key = buildRequestKey({ type, category, status, sort, page, query, refreshIndex });

    itemsApi
      .list({ type, category, status, sort, q: query, page, limit: PAGE_SIZE }, controller.signal)
      .then((payload) => {
        if (controller.signal.aborted) return;
        setResult({ key, items: payload.data, meta: payload.meta, error: null });
      })
      .catch((requestError) => {
        if (controller.signal.aborted || requestError?.name === 'AbortError') return;
        setResult((previous) => ({
          key,
          items: previous.items,
          meta: previous.meta,
          error: requestError,
        }));
      });

    return () => controller.abort();
  }, [type, category, status, sort, page, query, refreshIndex]);

  useEffect(() => {
    const controller = new AbortController();

    itemsApi
      .stats(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setStatsResult({ stats: data, loaded: true });
      })
      .catch((requestError) => {
        // A failed stats request should not hide the board itself; the stat
        // cards simply keep their last known values.
        if (controller.signal.aborted || requestError?.name === 'AbortError') return;
        setStatsResult((previous) => ({ ...previous, loaded: false }));
      });

    return () => controller.abort();
  }, [refreshIndex]);

  const loading = result.key !== requestKey;

  return {
    items: loading ? [] : result.items,
    meta: result.meta,
    stats: statsResult.stats,
    statsLoaded: statsResult.loaded,
    loading,
    error: loading ? null : result.error,
    refresh,
  };
}
