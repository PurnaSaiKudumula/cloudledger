import { useEffect, useState } from 'react';

import { resourcesApi } from './api/resources.js';
import FilterBar from './components/FilterBar.jsx';
import ResourceForm from './components/ResourceForm.jsx';
import ResourceTable from './components/ResourceTable.jsx';
import SummaryCards from './components/SummaryCards.jsx';

const EMPTY_FILTERS = { search: '', provider: '', status: '' };
const PAGE_SIZE = 10;

export default function App() {
  const [resources, setResources] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 0, total: 0 });
  const [summary, setSummary] = useState(null);
  const [summaryError, setSummaryError] = useState('');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [formState, setFormState] = useState({ open: false, editing: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(filters.search.trim()), 300);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, filters.provider, filters.status]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    resourcesApi.list({
      search: searchTerm,
      provider: filters.provider,
      status: filters.status,
      page,
      limit: PAGE_SIZE,
      sort: '-createdAt',
    })
      .then((listResponse) => {
        if (cancelled) return;
        setResources(listResponse.data);
        setMeta(listResponse.meta);
        setPage((current) => Math.max(1, Math.min(current, listResponse.meta.pages || 1)));
      })
      .catch((requestError) => {
        if (!cancelled) setError(requestError.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    resourcesApi.summary()
      .then((summaryResponse) => {
        if (cancelled) return;
        setSummary(summaryResponse.data);
        setSummaryError('');
      })
      .catch((requestError) => {
        if (!cancelled) setSummaryError(requestError.message);
      });

    return () => {
      cancelled = true;
    };
  }, [searchTerm, filters.provider, filters.status, page, refreshKey]);

  const handleSave = async (payload) => {
    if (formState.editing) {
      await resourcesApi.update(formState.editing._id, payload);
      setNotice({ type: 'success', message: 'Resource updated.' });
    } else {
      await resourcesApi.create(payload);
      setNotice({ type: 'success', message: 'Resource added.' });
    }
    setFormState({ open: false, editing: null });
    setPage(1);
    setRefreshKey((key) => key + 1);
  };

  const handleDelete = async (resource) => {
    if (!window.confirm(`Delete "${resource.name}"? This cannot be undone.`)) return;
    try {
      await resourcesApi.remove(resource._id);
      setNotice({ type: 'success', message: 'Resource deleted.' });
      setRefreshKey((key) => key + 1);
    } catch (deleteError) {
      setNotice({ type: 'error', message: deleteError.message });
    }
  };

  const openCreate = () => setFormState({ open: true, editing: null });
  const openEdit = (resource) => setFormState({ open: true, editing: resource });
  const closeForm = () => setFormState({ open: false, editing: null });
  const clearFilters = () => setFilters(EMPTY_FILTERS);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <span className="eyebrow">Cloud cost tracker</span>
          <h1>CloudLedger</h1>
          <p>Keep cloud resources and their monthly spend in one place.</p>
        </div>
        <button type="button" className="button button-primary" onClick={openCreate}>
          + Add resource
        </button>
      </header>

      <main>
        {notice && (
          <div className={`notice notice-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
            <span>{notice.message}</span>
            <button type="button" className="notice-close" onClick={() => setNotice(null)}>
              ✕
            </button>
          </div>
        )}

        <SummaryCards summary={summary} />
        {summaryError && <p className="notice notice-error" role="alert">{summaryError}</p>}

        {formState.open && (
          <ResourceForm
            initial={formState.editing}
            onSave={handleSave}
            onCancel={closeForm}
          />
        )}

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Resources</h2>
              <p className="subtle">{meta.total} total, {PAGE_SIZE} per page</p>
            </div>
          </div>

          <FilterBar filters={filters} onChange={setFilters} onClear={clearFilters} />

          {error && (
            <div className="notice notice-error" role="alert">
              {error} <button type="button" onClick={() => setRefreshKey((key) => key + 1)}>Retry</button>
            </div>
          )}

          {loading ? <p className="loading">Loading resources…</p> : (
            <ResourceTable resources={resources} onEdit={openEdit} onDelete={handleDelete} />
          )}

          <div className="pagination">
            <button
              type="button"
              className="button button-small"
              disabled={page <= 1}
              onClick={() => setPage((value) => value - 1)}
            >
              Previous
            </button>
            <span>Page {meta.page} {meta.pages ? `of ${meta.pages}` : ''}</span>
            <button
              type="button"
              className="button button-small"
              disabled={meta.pages === 0 || page >= meta.pages}
              onClick={() => setPage((value) => value + 1)}
            >
              Next
            </button>
          </div>
        </section>
      </main>

      <footer className="app-footer">
        CloudLedger · Cloud resource and spend tracking · Data is stored in MongoDB
      </footer>
    </div>
  );
}
