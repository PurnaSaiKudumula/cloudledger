import { PROVIDERS, STATUSES } from '../utils/formValidation.js';

export default function FilterBar({ filters, onChange, onClear }) {
  const update = (event) => onChange({ ...filters, [event.target.name]: event.target.value });

  return (
    <div className="filter-bar">
      <label className="field filter-field">
        <span>Search</span>
        <input
          type="search"
          name="search"
          placeholder="Name, service or region"
          value={filters.search}
          onChange={update}
        />
      </label>
      <label className="field filter-field">
        <span>Provider</span>
        <select name="provider" value={filters.provider} onChange={update}>
          <option value="">All providers</option>
          {PROVIDERS.map((provider) => (
            <option key={provider} value={provider}>
              {provider}
            </option>
          ))}
        </select>
      </label>
      <label className="field filter-field">
        <span>Status</span>
        <select name="status" value={filters.status} onChange={update}>
          <option value="">All statuses</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="button button-ghost" onClick={onClear}>
        Clear
      </button>
    </div>
  );
}
