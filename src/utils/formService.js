export async function submitLeadInquiry({ formConfig, contact, payload }) {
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
    return { delivered: true, mode: 'web3forms' };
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
    return { delivered: true, mode: 'formspree' };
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
    delivered: false,
    mode: 'direct',
    mailtoUrl,
    whatsappUrl,
  };
}
