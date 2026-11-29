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

export const campService = {
  getCamps: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    );
    const query = new URLSearchParams(clean).toString();
    return fetch(`${API_BASE}/camps${query ? `?${query}` : ''}`).then(handleResponse);
  },

  getCampDetails: (id) =>
    fetch(`${API_BASE}/camps/${id}`).then(handleResponse),

  createCamp: (data) =>
    fetch(`${API_BASE}/camps`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    }).then(handleResponse),

  registerForCamp: (campId, data) =>
    fetch(`${API_BASE}/camps/${campId}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    }).then(handleResponse),

  cancelRegistration: (registrationId) =>
    fetch(`${API_BASE}/camps/registrations/${registrationId}`, {
      method: 'DELETE',
    }).then(handleResponse),

  getMyRegistrations: () =>
    fetch(`${API_BASE}/camps/registrations/my`, {
      headers: { ...getAuthHeader() },
    }).then(handleResponse),
};

export default campService;
