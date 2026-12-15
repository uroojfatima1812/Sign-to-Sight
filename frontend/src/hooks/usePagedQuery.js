import { useCallback, useEffect, useRef, useState } from 'react';
import { useDebounce } from './useDebounce.js';
import { errMsg, isCanceled } from '../utils/errors.js';

/**
 * Loads one page of a server-paginated, server-sorted list (manual sections 6.5 and 6.6).
 *   const list = usePagedQuery(listUsers, { defaultSortBy: 'createdAt', limit: 8 });
 *   list.items  list.pagination  list.loading  list.error  list.extra
 *   list.setPage(n)  list.toggleSort('name')  list.setQ('ali')  list.setFilter('role','teacher')  list.reload()
 * - The search text is debounced: typing "computer" sends one request, not eight.
 * - Changing search, filter or sort returns to page 1.
 * - A running request is cancelled when a newer one starts, so a slow old answer cannot overwrite a newer one.
 */
export default function usePagedQuery(fetcher, { defaultSortBy = 'createdAt', defaultOrder = 'desc', limit = 10, initialFilters = {}, debounceMs = 400 } = {}) {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ sortBy: defaultSortBy, order: defaultOrder });
  const [q, setQState] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ items: null, pagination: null, extra: {}, loading: true, error: '' });

  const debouncedQ = useDebounce(q, debounceMs);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const filtersKey = JSON.stringify(filters);

  useEffect(() => {
    const controller = new AbortController();
    const search = debouncedQ.trim();
    const activeFilters = Object.fromEntries(Object.entries(JSON.parse(filtersKey)).filter(([, v]) => v !== '' && v != null));
    const params = { page, limit, sortBy: sort.sortBy, order: sort.order, ...(search ? { q: search } : {}), ...activeFilters };
    setState((s) => ({ ...s, loading: true, error: '' }));
    fetcherRef.current(params, controller.signal)
      .then(({ items, pagination, ...extra }) => {
        setState({ items, pagination, extra, loading: false, error: '' });
        // e.g. the last row of the last page was deleted: step back to the last page that still exists
        if (pagination.totalPages > 0 && page > pagination.totalPages) setPage(pagination.totalPages);
      })
      .catch((e) => {
        if (isCanceled(e)) return;
        setState((s) => ({ ...s, loading: false, error: errMsg(e) }));
      });
    return () => controller.abort();
  }, [page, limit, sort.sortBy, sort.order, debouncedQ, filtersKey, reloadKey]);

  const setQ = useCallback((value) => { setQState(value); setPage(1); }, []);
  const setFilter = useCallback((name, value) => { setFilters((f) => ({ ...f, [name]: value })); setPage(1); }, []);
  // Click a column: first click ascending, second descending
  const toggleSort = useCallback((field) => {
    setSort((s) => (s.sortBy === field ? { sortBy: field, order: s.order === 'asc' ? 'desc' : 'asc' } : { sortBy: field, order: 'asc' }));
    setPage(1);
  }, []);
  // For <select> sorting: "createdAt:desc"
  const setSortValue = useCallback((value) => {
    const [sortBy, order] = String(value).split(':');
    setSort({ sortBy, order: order === 'asc' ? 'asc' : 'desc' });
    setPage(1);
  }, []);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return {
    ...state, page, setPage, sortBy: sort.sortBy, order: sort.order, sortValue: `${sort.sortBy}:${sort.order}`,
    toggleSort, setSortValue, q, setQ, filters, setFilter, reload,
    setError: (error) => setState((s) => ({ ...s, error })),
  };
}
