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

export const authService = {
  register: (data) =>
    fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),

  login: (data) =>
    fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),

  forgotPassword: (email) =>
    fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    }).then(handleResponse),

  resetPassword: (email, otpCode, newPassword) =>
    fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp_code: otpCode, new_password: newPassword }),
    }).then(handleResponse),

  verifyOtp: (email, otpCode) =>
    fetch(`${API_BASE}/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp_code: otpCode }),
    }).then(handleResponse),

  getCurrentUser: () =>
    fetch(`${API_BASE}/auth/me`, {
      headers: { ...getAuthHeader() },
    }).then(handleResponse),
};

export default authService;
