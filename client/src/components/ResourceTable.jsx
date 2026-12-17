import { formatCurrency, formatDate } from '../utils/format.js';

export default function ResourceTable({ resources, onEdit, onDelete }) {
  if (!resources.length) {
    return (
      <div className="empty-state">
        <strong>No resources found</strong>
        <p>Try different filters or add your first cloud resource.</p>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="resource-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Provider</th>
            <th>Service</th>
            <th className="numeric">Monthly cost</th>
            <th>Status</th>
            <th>Region</th>
            <th>Added</th>
            <th className="actions-heading">Actions</th>
          </tr>
        </thead>
        <tbody>
          {resources.map((resource) => (
            <tr key={resource._id}>
              <td>
                <strong>{resource.name}</strong>
                {resource.owner && <span className="subtle">Owner: {resource.owner}</span>}
              </td>
              <td>
                <span className={`badge badge-${resource.provider.toLowerCase()}`}>{resource.provider}</span>
              </td>
              <td>{resource.service}</td>
              <td className="numeric">{formatCurrency(resource.monthlyCost)}</td>
              <td>
                <span className={`status status-${resource.status}`}>{resource.status}</span>
              </td>
              <td>{resource.region || '—'}</td>
              <td>{formatDate(resource.createdAt)}</td>
              <td className="actions">
                <button type="button" className="button button-small" onClick={() => onEdit(resource)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="button button-small button-danger"
                  onClick={() => onDelete(resource)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
