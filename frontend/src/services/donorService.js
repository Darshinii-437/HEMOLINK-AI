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

export const donorService = {
  getProfile: () =>
    fetch(`${API_BASE}/donors/profile`, {
      headers: { ...getAuthHeader() },
    }).then(handleResponse),

  updateProfile: (data) =>
    fetch(`${API_BASE}/donors/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    }).then(handleResponse),

  getAppointments: () =>
    fetch(`${API_BASE}/donors/appointments`, {
      headers: { ...getAuthHeader() },
    }).then(handleResponse),

  createAppointment: (data) =>
    fetch(`${API_BASE}/donors/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    }).then(handleResponse),

  cancelAppointment: (id) =>
    fetch(`${API_BASE}/donors/appointments/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() },
    }).then(handleResponse),

  getHistory: () =>
    fetch(`${API_BASE}/donors/history`, {
      headers: { ...getAuthHeader() },
    }).then(handleResponse),

  getAlerts: (bloodGroup) => {
    const query = bloodGroup ? `?blood_group=${encodeURIComponent(bloodGroup)}` : '';
    return fetch(`${API_BASE}/donors/alerts${query}`).then(handleResponse);
  },

  createAlert: (data) =>
    fetch(`${API_BASE}/donors/alerts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    }).then(handleResponse),

  respondToAlert: (alertId, data) =>
    fetch(`${API_BASE}/donors/alerts/${alertId}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    }).then(handleResponse),

  getNetworkMetrics: () =>
    fetch(`${API_BASE}/donors/network`).then(handleResponse),
};

export default donorService;
