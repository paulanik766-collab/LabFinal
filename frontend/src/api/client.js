const TOKEN_KEY = 'club_election_token';
const EXPIRES_KEY = 'club_election_expires_at';

export function getAuthToken() {
  const token = localStorage.getItem(TOKEN_KEY);
  const expiresAt = Number(localStorage.getItem(EXPIRES_KEY) || 0);
  if (!token || !expiresAt || Date.now() >= expiresAt) {
    clearAuthSession();
    return null;
  }
  return token;
}

export function getSessionExpiresAt() {
  return Number(localStorage.getItem(EXPIRES_KEY) || 0);
}

export function setAuthSession(token, expiresAt) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(EXPIRES_KEY, String(expiresAt));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EXPIRES_KEY);
}

export async function apiFetch(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401) {
      clearAuthSession();
      window.dispatchEvent(new CustomEvent('auth:expired', { detail: data.error }));
    }
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return data;
}
