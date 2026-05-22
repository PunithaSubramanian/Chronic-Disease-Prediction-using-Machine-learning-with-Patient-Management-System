const BASE = 'http://localhost:2204/api';

const token = () => {
  try { return JSON.parse(sessionStorage.getItem('cc_user'))?.token || ''; }
  catch { return ''; }
};

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token()}`,
});

async function handle(res) {
  if (res.status === 401) { sessionStorage.removeItem('cc_user'); window.location.reload(); }
  const ct = res.headers.get('content-type') || '';
  const body = ct.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) throw new Error(typeof body === 'string' ? body : body?.message || 'Request failed');
  return body;
}

const api = {
  get:   path        => fetch(`${BASE}${path}`, { headers: authHeaders() }).then(handle),
  post:  (path, b)   => fetch(`${BASE}${path}`, { method:'POST',   headers: authHeaders(), body: JSON.stringify(b) }).then(handle),
  put:   (path, b)   => fetch(`${BASE}${path}`, { method:'PUT',    headers: authHeaders(), body: JSON.stringify(b) }).then(handle),
  patch: (path, b)   => fetch(`${BASE}${path}`, { method:'PATCH',  headers: authHeaders(), body: JSON.stringify(b) }).then(handle),
  patchQ:(path, q)   => fetch(`${BASE}${path}?${q}`, { method:'PATCH', headers: authHeaders() }).then(handle),
  del:   path        => fetch(`${BASE}${path}`, { method:'DELETE', headers: authHeaders() }).then(handle),

  // multipart (no Content-Type header — browser sets it with boundary)
  postForm: (path, fd) => fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}` },
    body: fd,
  }).then(handle),

  // auth (no JWT)
  login:    b => fetch(`${BASE}/auth/login`,    { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(b) }).then(handle),
  register: b => fetch(`${BASE}/auth/register`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(b) }).then(handle),
};

export default api;
