const API_BASE = '/api';

async function handleResponse(response) {
  if (!response.ok) {
    let errDetail = 'An error occurred while communicating with the server.';
    try {
      const errData = await response.json();
      errDetail = errData.detail || errData.message || JSON.stringify(errData);
    } catch {
      errDetail = response.statusText || `HTTP Error ${response.status}`;
    }
    throw new Error(errDetail);
  }
  return response.json();
}

function getAuthHeader() {
  const token = localStorage.getItem('lifelink_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const organService = {
  getPledges: () =>
    fetch(`${API_BASE}/organs/pledges`).then(handleResponse),

  createPledge: (data) =>
    fetch(`${API_BASE}/organs/pledges`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),

  getCoordinations: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    );
    const query = new URLSearchParams(clean).toString();
    return fetch(`${API_BASE}/organs/coordination${query ? `?${query}` : ''}`).then(handleResponse);
  },

  getCoordinationDetails: (id) =>
    fetch(`${API_BASE}/organs/coordination/${id}`).then(handleResponse),

  createCoordination: (data) =>
    fetch(`${API_BASE}/organs/coordination`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    }).then(handleResponse),

  getTransports: () =>
    fetch(`${API_BASE}/organs/transports`).then(handleResponse),

  getTransportDetails: (id) =>
    fetch(`${API_BASE}/organs/transports/${id}`).then(handleResponse),

  updateTransportStage: (id, data) =>
    fetch(`${API_BASE}/organs/transports/${id}/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    }).then(handleResponse),
};

export default organService;
