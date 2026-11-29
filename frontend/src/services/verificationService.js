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

export const verificationService = {
  checkStatus: (query) => {
    const encoded = encodeURIComponent(query);
    return fetch(`${API_BASE}/verification/check?query=${encoded}`).then(handleResponse);
  },

  getAdminOverview: () =>
    fetch(`${API_BASE}/admin/overview`, {
      headers: { ...getAuthHeader() },
    }).then(handleResponse),

  verifyFacility: (facilityId, isVerified) =>
    fetch(`${API_BASE}/admin/facilities/${facilityId}/verify?verified=${isVerified}`, {
      method: 'PATCH',
      headers: { ...getAuthHeader() },
    }).then(handleResponse),
};

export default verificationService;
