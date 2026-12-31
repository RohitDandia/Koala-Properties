export async function checkAdminSession() {
  try {
    const res = await fetch(`/api/auth?t=${Date.now()}`, {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      return { authenticated: true, configured: false, localMode: true };
    }
    return await res.json();
  } catch {
    return { authenticated: true, configured: false, localMode: true };
  }
}

export async function loginAdmin(username, password) {
  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ username, password }),
  });
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    return { ok: true, authenticated: true, localMode: true };
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Login failed (HTTP ${res.status}).`);
  }
  return data;
}

export async function logoutAdmin() {
  await fetch('/api/auth', {
    method: 'DELETE',
    credentials: 'same-origin',
  }).catch(() => null);
}

export async function fetchAdminLeads() {
  const res = await fetch(`/api/leads?t=${Date.now()}`, {
    cache: 'no-store',
    credentials: 'same-origin',
  });
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    return { leads: [], localMode: true };
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    return { unauthorized: true, leads: [] };
  }
  return { leads: Array.isArray(data.leads) ? data.leads : [] };
}

export async function deleteAdminLead(id) {
  const res = await fetch('/api/leads', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ id }),
  });
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) return { ok: true };
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Failed to delete lead (HTTP ${res.status}).`);
  }
  return data;
}

export async function runDryRunMediaAudit() {
  const res = await fetch(`/api/media-audit?t=${Date.now()}`, {
    cache: 'no-store',
    credentials: 'same-origin',
  });
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    throw new Error('Media audit requires a deployed Vercel environment.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Media audit failed (HTTP ${res.status}).`);
  }
  return data;
}
