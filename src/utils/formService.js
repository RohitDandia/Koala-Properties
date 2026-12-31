const LOCAL_LEADS_KEY = 'koala_properties_leads_v1';

export function isValidPhone(phone) {
  const raw = String(phone || '').trim();
  if (!raw || /[a-zA-Z]/.test(raw)) return false;
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidOptionalEmail(email) {
  const raw = String(email || '').trim();
  if (!raw) return true;
  if (raw.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw);
}

export function getLocalLeads() {
  try {
    const raw = localStorage.getItem(LOCAL_LEADS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalLead(lead) {
  try {
    const existing = getLocalLeads();
    const entry = {
      id: lead.id || `lead-${Date.now()}`,
      createdAt: lead.createdAt || new Date().toISOString(),
      ...lead,
    };
    localStorage.setItem(LOCAL_LEADS_KEY, JSON.stringify([entry, ...existing].slice(0, 100)));
    return entry;
  } catch {
    return lead;
  }
}

export async function submitLeadInquiry({ formConfig, contact, payload }) {
  if (!String(payload?.name || '').trim() || String(payload.name).trim().length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (!isValidPhone(payload?.phone)) {
    throw new Error('Please enter a valid 10–15 digit phone or WhatsApp number.');
  }
  if (!isValidOptionalEmail(payload?.email)) {
    throw new Error('Please enter a valid email address or leave it blank.');
  }

  let cloudSaved = false;
  let savedId = null;

  const leadRes = await fetch('/api/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => null);

  if (leadRes) {
    const ct = leadRes.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const data = await leadRes.json().catch(() => ({}));
      if (!leadRes.ok) {
        throw new Error(data?.error || 'Could not submit inquiry. Please try WhatsApp.');
      }
      cloudSaved = Boolean(data?.cloudEnabled);
      savedId = data?.leadId || null;
    }
  }

  saveLocalLead(savedId ? { ...payload, id: savedId } : payload);

  const { provider, web3formsAccessKey, formspreeEndpoint } = formConfig || {};
  const trimmedKey = (web3formsAccessKey || '').trim();
  const trimmedEndpoint = (formspreeEndpoint || '').trim();

  if (provider === 'web3forms' && trimmedKey) {
    const { _gotcha: _, ...publicPayload } = payload;
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        access_key: trimmedKey,
        subject: publicPayload.subject || 'New Inquiry — Koala Properties Jaipur',
        from_name: 'Koala Properties Jaipur',
        ...publicPayload,
      }),
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Unable to send inquiry right now.');
    }
    return { delivered: true, cloudSaved, mode: 'web3forms' };
  }

  if (provider === 'formspree' && trimmedEndpoint) {
    const response = await fetch(trimmedEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error('Unable to send inquiry right now.');
    }
    return { delivered: true, cloudSaved, mode: 'formspree' };
  }

  const lines = Object.entries(payload)
    .filter(([k, v]) => k !== '_gotcha' && v)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');

  const subject = encodeURIComponent(
    payload.subject || 'Private Property Inquiry — Koala Properties Jaipur'
  );
  const body = encodeURIComponent(lines);
  const mailtoUrl = `mailto:${contact.email}?subject=${subject}&body=${body}`;
  const whatsappUrl = `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}?text=${body}`;

  return {
    delivered: cloudSaved,
    cloudSaved,
    mode: cloudSaved ? 'cloud-inbox' : 'direct',
    mailtoUrl,
    whatsappUrl,
  };
}
