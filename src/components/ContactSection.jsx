import { useState, useMemo } from 'react';
import {
  Mail,
  MapPin,
  Phone,
  Send,
  CheckCircle2,
  MessageCircle,
  Loader2,
  Home,
  Building2,
} from 'lucide-react';
import { PROPERTY_CATEGORIES } from '../config/siteConfig';
import { submitLeadInquiry } from '../utils/formService';

export default function ContactSection({ contact, brand, formIntegration, localities }) {
  const [inquiryMode, setInquiryMode] = useState('buy'); // 'buy' | 'sell'
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitResult, setSubmitResult] = useState(null);

  const defaultLocs = useMemo(
    () =>
      localities && localities.length > 0
        ? localities
        : [
            'Civil Lines',
            'Main Vaishali Nagar',
            'Malviya Nagar',
            'C-Scheme',
            'Jagatpura',
            'Bapu Nagar',
            'Amer Foothills',
          ],
    [localities]
  );

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: defaultLocs[0] || 'Civil Lines',
    budget: '₹3 Cr – ₹6 Cr',
    propertyType: PROPERTY_CATEGORIES[1] || 'Villa',
    bhkAndArea: '',
    expectedPrice: '',
    message: '',
    _gotcha: '',
  });

  const selectedCity = defaultLocs.includes(form.city) ? form.city : defaultLocs[0] || '';

  const handleModeSwitch = (nextMode) => {
    if (nextMode === inquiryMode) return;
    setInquiryMode(nextMode);
    setSubmitResult(null);
    setSubmitError('');
    setForm((prev) => ({
      ...prev,
      bhkAndArea: '',
      expectedPrice: '',
      message: '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const payload =
        inquiryMode === 'sell'
          ? {
              leadType: 'Seller / List Property',
              subject: `Sell Property Listing: ${form.propertyType} in ${form.city}`,
              name: form.name,
              email: form.email,
              phone: form.phone,
              locality: selectedCity,
              propertyType: form.propertyType,
              bhkAndArea: form.bhkAndArea,
              expectedPrice: form.expectedPrice,
              message: form.message || 'Looking to list my Jaipur property with Koala Properties.',
              _gotcha: form._gotcha,
            }
          : {
              leadType: 'Buyer Consultation',
              subject: `Private Consultation: ${selectedCity} (${form.budget})`,
              name: form.name,
              email: form.email,
              phone: form.phone,
              locality: selectedCity,
              budget: form.budget,
              message: form.message || 'Interested in curated Jaipur residences.',
              _gotcha: form._gotcha,
            };

      const result = await submitLeadInquiry({
        formConfig: formIntegration,
        contact,
        payload,
      });
      setSubmitResult(result);
    } catch (err) {
      setSubmitError(err.message || 'Could not send inquiry. Please try WhatsApp or phone.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappText = encodeURIComponent(
    inquiryMode === 'sell'
      ? `Hello ${brand.name}, I would like to list/sell my ${form.propertyType} in ${selectedCity}, Jaipur.`
      : `Hello ${brand.name}, I would like to inquire about Jaipur residential properties in ${selectedCity} (${form.budget}).`
  );

  return (
    <section id="contact" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
      <div className="arch-hairline mb-16" />

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div
              className="text-xs font-semibold uppercase tracking-[0.22em]"
              style={{ color: 'var(--brand-accent)' }}
            >
              PRIVATE ADVISORY DESK
            </div>
            <h2
              className="mt-2 font-display text-3xl font-semibold sm:text-4xl"
              style={{ color: 'var(--text-main)' }}
            >
              Begin Your Jaipur Residence Search
            </h2>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Speak directly with our senior Jaipur residential advisors to acquire a home or discreetly list your Villa, Kothi, or Apartment/Flat.
            </p>
          </div>

          <div className="card-surface space-y-4 p-6">
            <div className="flex items-start gap-3.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--brand-accent)' }} />
              <div>
                <div className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Direct Line
                </div>
                <a
                  href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                  className="text-sm font-semibold hover:underline"
                  style={{ color: 'var(--text-main)' }}
                >
                  {contact.phone}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--brand-accent)' }} />
              <div>
                <div className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Email
                </div>
                <a
                  href={`mailto:${contact.email}`}
                  className="text-sm font-semibold hover:underline"
                  style={{ color: 'var(--text-main)' }}
                >
                  {contact.email}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--brand-accent)' }} />
              <div>
                <div className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Office Location
                </div>
                <div className="text-sm font-medium" style={{ color: 'var(--text-main)' }}>
                  {contact.address}
                </div>
              </div>
            </div>

            <a
              href={`https://wa.me/${contact.whatsapp.replace(/\D/g, '')}?text=${whatsappText}`}
              target="_blank"
              rel="noreferrer"
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--brand-accent-soft)',
                border: '1px solid var(--brand-accent)',
                color: 'var(--text-main)',
              }}
            >
              <MessageCircle className="h-4 w-4" style={{ color: 'var(--brand-accent)' }} />
              Chat via WhatsApp Concierge
            </a>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="card-surface p-6 sm:p-8">
            <div className="mb-6 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleModeSwitch('buy')}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer"
                style={{
                  backgroundColor: inquiryMode === 'buy' ? 'var(--brand-primary)' : 'var(--surface-bg)',
                  color: inquiryMode === 'buy' ? '#FFFFFF' : 'var(--text-main)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Home className="h-3.5 w-3.5" style={{ color: inquiryMode === 'buy' ? 'var(--brand-accent)' : 'inherit' }} />
                I&apos;m Looking to Buy
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('sell')}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer"
                style={{
                  backgroundColor: inquiryMode === 'sell' ? 'var(--brand-primary)' : 'var(--surface-bg)',
                  color: inquiryMode === 'sell' ? '#FFFFFF' : 'var(--text-main)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Building2 className="h-3.5 w-3.5" style={{ color: inquiryMode === 'sell' ? 'var(--brand-accent)' : 'inherit' }} />
                List / Sell My Property
              </button>
            </div>

            {submitResult ? (
              <div className="py-10 text-center space-y-4">
                <CheckCircle2
                  className="mx-auto h-11 w-11"
                  style={{ color: 'var(--brand-accent)' }}
                />
                <h3 className="font-display text-3xl font-semibold" style={{ color: 'var(--text-main)' }}>
                  {submitResult.delivered ? 'Request Received' : 'Brief Ready to Send'}
                </h3>
                <p className="mx-auto max-w-md text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {submitResult.delivered
                    ? `Thank you, ${form.name || 'valued guest'}. Your ${inquiryMode === 'sell' ? 'property listing request' : 'consultation inquiry'} in ${selectedCity} has been saved for our Jaipur team.`
                    : `Your ${inquiryMode === 'sell' ? 'property listing brief' : 'consultation brief'} for ${selectedCity} is ready. Send it immediately via WhatsApp or your email app:`}
                </p>

                {!submitResult.delivered && (
                  <div className="mx-auto flex max-w-sm flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
                    <a
                      href={submitResult.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: 'var(--brand-primary)' }}
                    >
                      <MessageCircle className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                      Send on WhatsApp
                    </a>
                    <a
                      href={submitResult.mailtoUrl}
                      className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
                      style={{
                        border: '1px solid var(--brand-accent)',
                        color: 'var(--text-main)',
                      }}
                    >
                      <Mail className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                      Send via Email App
                    </a>
                  </div>
                )}

                <div>
                  <button
                    type="button"
                    onClick={() => setSubmitResult(null)}
                    className="mt-2 rounded-full px-6 py-2.5 text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    Submit Another Request
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <input
                  type="text"
                  name="_gotcha"
                  value={form._gotcha}
                  onChange={(e) => setForm({ ...form, _gotcha: e.target.value })}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />
                <h3 className="font-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
                  {inquiryMode === 'sell'
                    ? 'List Your Jaipur Property With Us'
                    : 'Request a Private Consultation'}
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Rohan Mehta"
                      className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--surface-bg)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-main)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--surface-bg)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-main)',
                      }}
                    />
                  </div>
                </div>

                {inquiryMode === 'sell' ? (
                  <>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                          Property Type
                        </label>
                        <select
                          value={form.propertyType}
                          onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
                          className="w-full rounded-xl px-4 py-2.5 text-sm outline-none cursor-pointer"
                          style={{
                            backgroundColor: 'var(--surface-bg)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-main)',
                          }}
                        >
                          {PROPERTY_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                          Jaipur Locality
                        </label>
                        <select
                          value={selectedCity}
                          onChange={(e) => setForm({ ...form, city: e.target.value })}
                          className="w-full rounded-xl px-4 py-2.5 text-sm outline-none cursor-pointer"
                          style={{
                            backgroundColor: 'var(--surface-bg)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-main)',
                          }}
                        >
                          {defaultLocs.map((loc) => (
                            <option key={loc} value={loc}>
                              {loc}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                          Expected Price
                        </label>
                        <input
                          type="text"
                          value={form.expectedPrice}
                          onChange={(e) => setForm({ ...form, expectedPrice: e.target.value })}
                          placeholder="e.g. ₹4.50 Cr / ₹85 L"
                          className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                          style={{
                            backgroundColor: 'var(--surface-bg)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-main)',
                          }}
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                          BHK &amp; Area (sq.ft. / Gaj)
                        </label>
                        <input
                          type="text"
                          value={form.bhkAndArea}
                          onChange={(e) => setForm({ ...form, bhkAndArea: e.target.value })}
                          placeholder="e.g. 4 BHK · 3,800 sq.ft. · 300 Gaj"
                          className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                          style={{
                            backgroundColor: 'var(--surface-bg)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-main)',
                          }}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                          Email <span className="font-normal normal-case opacity-75">(Optional)</span>
                        </label>
                        <input
                          type="email"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="name@domain.com"
                          className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                          style={{
                            backgroundColor: 'var(--surface-bg)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-main)',
                          }}
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                        Email <span className="font-normal normal-case opacity-75">(Optional)</span>
                      </label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="name@domain.com"
                        className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--surface-bg)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-main)',
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                        Jaipur Locality
                      </label>
                      <select
                        value={selectedCity}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        className="w-full rounded-xl px-4 py-2.5 text-sm outline-none cursor-pointer"
                        style={{
                          backgroundColor: 'var(--surface-bg)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-main)',
                        }}
                      >
                        {defaultLocs.map((loc) => (
                          <option key={loc} value={loc}>
                            {loc}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                        Budget Range
                      </label>
                      <select
                        value={form.budget}
                        onChange={(e) => setForm({ ...form, budget: e.target.value })}
                        className="w-full rounded-xl px-4 py-2.5 text-sm outline-none cursor-pointer"
                        style={{
                          backgroundColor: 'var(--surface-bg)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-main)',
                        }}
                      >
                        <option>₹75 L – ₹2 Cr</option>
                        <option>₹2 Cr – ₹5 Cr</option>
                        <option>₹5 Cr – ₹10 Cr</option>
                        <option>₹10 Cr+</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    {inquiryMode === 'sell' ? 'Property Highlights & Address' : 'Preferences & Timeline'}
                  </label>
                  <textarea
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder={
                      inquiryMode === 'sell'
                        ? 'Share sector/lane details, JDA patta status, facing, or preferred visit timing...'
                        : 'Share preferred Jaipur localities, BHK (e.g. 3-4 BHK, 5 BHK), apartments/flats, villa, or kothi preference...'
                    }
                    className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--surface-bg)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-main)',
                    }}
                  />
                </div>

                {submitError && (
                  <p className="text-xs text-red-600">{submitError}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer shadow-sm"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" style={{ color: 'var(--brand-accent)' }} />
                  )}
                  {submitting
                    ? 'Sending...'
                    : inquiryMode === 'sell'
                    ? 'Submit Property for Listing'
                    : 'Send Private Inquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
