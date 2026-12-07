// Central API helper.
// In the shared skeleton, passes x-user-id stub header from localStorage.
// Member 1 replaces this with Authorization: Bearer <token> and 401 handling.

const STUB_KEY = 'stub_user_id';

export function getStubUserId() {
  return localStorage.getItem(STUB_KEY) || '2'; // Default: Voter 1 (alice@club.edu)
}

export function setStubUserId(id) {
  localStorage.setItem(STUB_KEY, String(id));
}

export async function apiFetch(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'x-user-id': getStubUserId(),
    ...(options.headers || {}),
  };

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return data;
}
