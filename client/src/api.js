const TOKEN_KEY = 'fruk_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('NETWORK');
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = new Error((data && data.error) || `HTTP_${res.status}`);
    err.code = data && data.code;
    err.status = res.status;
    err.details = data && data.details;
    throw err;
  }
  return data;
}

export function fmtTZS(n) {
  const v = Math.round(Number(n) || 0);
  return `TZS ${v.toLocaleString('en-US')}`;
}

export function fmtNum(n) {
  return Math.round(Number(n) || 0).toLocaleString('en-US');
}

export function fmtDate(ts, lang = 'sw') {
  if (!ts) return '-';
  try {
    return new Date(ts).toLocaleString(lang === 'en' ? 'en-GB' : 'sw-TZ', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(ts);
  }
}
