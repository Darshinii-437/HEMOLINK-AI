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

function buildQuery(params = {}) {
  const clean = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      clean[key] = value;
    }
  }
  return new URLSearchParams(clean).toString();
}

export const api = {
  // System Health
  getHealth: () => fetch(`${API_BASE}/health`).then(handleResponse),

  // Facilities & Hospital Network
  getFacilities: (type) => {
    const url = type ? `${API_BASE}/hospitals?facility_type=${type}` : `${API_BASE}/hospitals`;
    return fetch(url).then(handleResponse);
  },
  getHospitalNetwork: (params = {}) => {
    const query = buildQuery(params);
    return fetch(`${API_BASE}/hospitals/network${query ? `?${query}` : ''}`).then(handleResponse);
  },
  getNearbyHospitals: (lat, lng, radiusKm = 10) => {
    const query = buildQuery({ lat, lng, radius_km: radiusKm });
    return fetch(`${API_BASE}/hospitals/nearby?${query}`).then(handleResponse);
  },
  geocodeLocation: (q) => {
    const query = buildQuery({ q });
    return fetch(`${API_BASE}/hospitals/geocode?${query}`).then(handleResponse);
  },
  getFacilityDetails: (id) => fetch(`${API_BASE}/hospitals/${id}`).then(handleResponse),

  // Inventory Management
  searchBlood: (params = {}) => {
    const query = buildQuery(params);
    return fetch(`${API_BASE}/blood/search${query ? `?${query}` : ''}`).then(handleResponse);
  },
  getInventory: (params = {}) => {
    const query = buildQuery(params);
    return fetch(`${API_BASE}/blood/inventory${query ? `?${query}` : ''}`).then(handleResponse);
  },
  getInventorySummary: (facilityId) => {
    const url = facilityId
      ? `${API_BASE}/blood/inventory/summary?facility_id=${facilityId}`
      : `${API_BASE}/blood/inventory/summary`;
    return fetch(url).then(handleResponse);
  },
  createInventory: (data) =>
    fetch(`${API_BASE}/blood/inventory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),

  updateInventory: (id, data) =>
    fetch(`${API_BASE}/blood/inventory/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),

  reserveStock: (id, data) =>
    fetch(`${API_BASE}/blood/inventory/${id}/reserve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),

  releaseStock: (id, data) =>
    fetch(`${API_BASE}/blood/inventory/${id}/release`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),

  // Emergency Requests
  createEmergencyRequest: (data) =>
    fetch(`${API_BASE}/emergency/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),

  getEmergencyRequests: (params = {}) => {
    const query = buildQuery(params);
    return fetch(`${API_BASE}/emergency/requests${query ? `?${query}` : ''}`).then(handleResponse);
  },

  getEmergencyRequest: (id) =>
    fetch(`${API_BASE}/emergency/requests/${id}`).then(handleResponse),

  updateEmergencyRequestStatus: (id, data) =>
    fetch(`${API_BASE}/emergency/requests/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),

  simulateEmergency: (data = {}) =>
    fetch(`${API_BASE}/emergency/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),

  // Compatibility Assist
  checkCompatibility: (data) =>
    fetch(`${API_BASE}/compatibility/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),

  getCompatibilityMatrix: () =>
    fetch(`${API_BASE}/compatibility/matrix`).then(handleResponse),

  // AI & Predictive Intelligence
  getDemandForecast: (params = {}) => {
    const query = buildQuery(params);
    return fetch(`${API_BASE}/ai/demand${query ? `?${query}` : ''}`).then(handleResponse);
  },

  getShortageRisk: (params = {}) => {
    const query = buildQuery(params);
    return fetch(`${API_BASE}/ai/shortage${query ? `?${query}` : ''}`).then(handleResponse);
  },

  getExpiryAnalysis: (facilityId) => {
    const url = facilityId ? `${API_BASE}/ai/expiry?facility_id=${facilityId}` : `${API_BASE}/ai/expiry`;
    return fetch(url).then(handleResponse);
  },

  recommendSources: (data) =>
    fetch(`${API_BASE}/ai/recommend-source`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),
};

export { authService } from './authService';
export { donorService } from './donorService';
export { campService } from './campService';
export { organService } from './organService';
export { verificationService } from './verificationService';

export default api;
