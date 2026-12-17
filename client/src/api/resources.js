const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new Error('Cannot reach the API. Is the server running?');
  }

  let body = {};
  try {
    body = await response.json();
  } catch {
    // Some error responses may not contain JSON.
  }

  if (!response.ok) {
    const error = new Error(body.message || `Request failed (${response.status})`);
    error.details = body.errors;
    error.status = response.status;
    throw error;
  }

  return body;
}

const toQuery = (params) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) query.set(key, value);
  });
  return query.toString();
};

export const resourcesApi = {
  list: (params = {}) => request(`/resources?${toQuery(params)}`),
  summary: () => request('/resources/summary'),
  create: (payload) => request('/resources', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) => request(`/resources/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => request(`/resources/${id}`, { method: 'DELETE' }),
};
