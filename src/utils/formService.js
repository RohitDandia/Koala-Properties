const LOCAL_LEADS_KEY = 'koala_properties_leads_v1';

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
  let cloudSaved = false;
  try {
    const leadRes = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (leadRes.ok) {
      const data = await leadRes.json();
      cloudSaved = Boolean(data?.cloudEnabled);
    }
  } catch {
    // Offline or local dev without API routes
  }

  saveLocalLead(payload);

  const { provider, web3formsAccessKey, formspreeEndpoint } = formConfig || {};
  const trimmedKey = (web3formsAccessKey || '').trim();
  const trimmedEndpoint = (formspreeEndpoint || '').trim();

  if (provider === 'web3forms' && trimmedKey) {
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        access_key: trimmedKey,
        subject: payload.subject || 'New Inquiry — Koala Properties Jaipur',
        from_name: 'Koala Properties Jaipur',
        ...payload,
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
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');

  const subject = encodeURIComponent(
    payload.subject || 'Private Property Inquiry — Koala Properties Jaipur'
  );
  const body = encodeURIComponent(lines);
  const mailtoUrl = `mailto:${contact.email}?subject=${subject}&body=${body}`;
  const whatsappUrl = `https://wa.me/${contact.whatsapp.replace(
    /\D/g,
    ''
  )}?text=${body}`;

  return {
    delivered: cloudSaved,
    cloudSaved,
    mode: cloudSaved ? 'cloud-inbox' : 'direct',
    mailtoUrl,
    whatsappUrl,
  };
}
