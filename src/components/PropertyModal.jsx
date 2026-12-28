import React, { useState, useEffect } from 'react';
import {
  X,
  MapPin,
  BedDouble,
  Maximize2,
  Compass,
  Calendar,
  CheckCircle2,
  Heart,
  ShieldCheck,
  Calculator,
  PhoneCall,
  Share2,
  Check,
  Mail,
  MessageCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LandPlot,
  BadgeCheck,
} from 'lucide-react';
import { formatPropertyPrice, getListingImages } from '../utils/themeUtils';
import { submitLeadInquiry } from '../utils/formService';

export default function PropertyModal({
  property,
  contact,
  formIntegration,
  isSaved,
  onToggleSave,
  onClose,
}) {
  const [downPaymentPct, setDownPaymentPct] = useState(25);
  const [tenureYears, setTenureYears] = useState(20);
  const [interestRate] = useState(8.5);
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorNote, setVisitorNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [inquiryResult, setInquiryResult] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  useEffect(() => {
    if (property) {
      setVisitorNote(
        property.isSold
          ? `I saw ${property.title} (Sold) and would like to know about similar available residences in ${property.city || 'Jaipur'}.`
          : `I would like to schedule a private viewing and receive the architectural dossier for ${property.title}.`
      );
      setInquiryResult(null);
      setSubmitError('');
      setCopiedLink(false);
      setActivePhotoIndex(0);
    }
  }, [property]);

  useEffect(() => {
    if (!property) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [property, onClose]);

  if (!property) return null;

  const images = getListingImages(property);
  const currentImage = images[activePhotoIndex] || images[0];

  const priceNum = Number(property.priceCr) || 0;
  const hasNumericPrice = priceNum > 0 && property.priceUnit !== 'POR';
  const loanCr = priceNum * (1 - downPaymentPct / 100);
  const loanInr = loanCr * 10000000;
  const monthlyRate = interestRate / 12 / 100;
  const months = tenureYears * 12;
  const emiInr =
    hasNumericPrice
      ? (loanInr * monthlyRate * Math.pow(1 + monthlyRate, months)) /
        (Math.pow(1 + monthlyRate, months) - 1)
      : 0;
  const emiLakhs = (emiInr / 100000).toFixed(2);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#residence=${property.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      window.location.hash = `residence=${property.id}`;
    }
  };

  const handleInquiry = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await submitLeadInquiry({
        formConfig: formIntegration,
        contact,
        payload: {
          leadType: property.isSold ? 'Similar Property Request' : 'Private Viewing Request',
          subject: `${property.isSold ? 'Similar Homes' : 'Private Viewing'}: ${property.title} (${property.location})`,
          residence: property.title,
          location: property.location,
          guidePrice: property.priceDisplay || formatPropertyPrice(property),
          name: visitorName,
          phone: visitorPhone,
          message: visitorNote,
        },
      });
      setInquiryResult(result);
    } catch (err) {
      setSubmitError(err.message || 'Could not submit inquiry. Please try WhatsApp or call.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={property.title}
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto shadow-2xl"
        style={{
          backgroundColor: 'var(--surface-card)',
          borderRadius: 'var(--radius-card)',
          color: 'var(--text-main)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/9] max-h-[400px] w-full overflow-hidden">
          <img
            src={currentImage}
            alt={`${property.title} photo ${activePhotoIndex + 1}`}
            className="h-full w-full object-cover transition-opacity duration-300"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(16,24,36,0.35) 0%, transparent 45%, rgba(16,24,36,0.8) 100%)',
            }}
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActivePhotoIndex((prev) => (prev - 1 + images.length) % images.length)
                }
                className="absolute left-3.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm hover:bg-black/70 cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setActivePhotoIndex((prev) => (prev + 1) % images.length)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm hover:bg-black/70 cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                {activePhotoIndex + 1} / {images.length}
              </div>
            </>
          )}

          <div className="absolute right-4 top-4 flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="flex h-10 items-center gap-1.5 rounded-full bg-white/95 px-3.5 text-xs font-semibold text-[#101824] shadow-md cursor-pointer"
              aria-label="Copy residence link"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Share2 className="h-3.5 w-3.5" />}
              <span>{copiedLink ? 'Link Copied' : 'Share'}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleSave(property.id)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-md cursor-pointer"
              aria-label="Save property"
            >
              <Heart
                className="h-4 w-4"
                style={{
                  color: isSaved ? 'var(--brand-accent)' : '#101824',
                  fill: isSaved ? 'var(--brand-accent)' : 'none',
                }}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#101824] shadow-md cursor-pointer"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="absolute bottom-5 left-5 right-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between text-white">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {property.isSold ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8B2635] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
                    Sold
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#101824]/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Available
                  </span>
                )}
                {property.reraId && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                    <BadgeCheck className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                    {property.reraId}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-widest text-white/85">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                  {property.location}
                </span>
                {property.mapUrl && (
                  <a
                    href={property.mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white hover:bg-white/25"
                  >
                    <span>Map</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                )}
              </div>
              <h2 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">
                {property.title}
              </h2>
            </div>
            <div className="sm:text-right">
              <div className="text-[11px] uppercase tracking-widest text-white/75">
                {property.isSold ? 'Closed Price' : 'Guide Price'}
              </div>
              <div className="font-display text-3xl font-semibold" style={{ color: 'var(--brand-accent)' }}>
                {property.priceDisplay || formatPropertyPrice(property)}
              </div>
            </div>
          </div>
        </div>

        {/* Thumbnail strip for multi-image galleries */}
        {images.length > 1 && (
          <div
            className="flex items-center gap-2.5 overflow-x-auto border-b px-6 py-3"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--surface-bg)' }}
          >
            {images.map((imgUrl, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActivePhotoIndex(idx)}
                className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg cursor-pointer transition-all"
                style={{
                  border:
                    activePhotoIndex === idx
                      ? '2px solid var(--brand-accent)'
                      : '1px solid var(--border-subtle)',
                  opacity: activePhotoIndex === idx ? 1 : 0.7,
                }}
              >
                <img src={imgUrl} alt={`Thumbnail ${idx + 1}`} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            {/* Key metrics strip */}
            <div
              className={`grid grid-cols-2 gap-3 rounded-xl p-4 ${
                property.plotGaj ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
              }`}
              style={{
                backgroundColor: 'var(--surface-bg)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Configuration
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                  <BedDouble className="h-4 w-4" style={{ color: 'var(--brand-accent)' }} />
                  {property.bhk || (property.beds ? `${property.beds} BHK` : 'Custom BHK')}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Built-Up Area
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                  <Maximize2 className="h-4 w-4" style={{ color: 'var(--brand-accent)' }} />
                  {Number(property.sqft).toLocaleString('en-IN')} sq.ft.
                </div>
              </div>
              {property.plotGaj && (
                <div>
                  <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Plot Size
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                    <LandPlot className="h-4 w-4" style={{ color: 'var(--brand-accent)' }} />
                    {property.plotGaj}
                  </div>
                </div>
              )}
              <div>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Orientation
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                  <Compass className="h-4 w-4" style={{ color: 'var(--brand-accent)' }} />
                  {property.facing || 'East Facing'}
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-display text-2xl font-semibold">Architectural Overview</h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {property.description}
              </p>
            </div>

            {property.highlights && property.highlights.length > 0 && (
              <div>
                <h3 className="font-display text-2xl font-semibold">Key Specifications</h3>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {property.highlights.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm"
                      style={{
                        backgroundColor: 'var(--surface-bg)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <CheckCircle2
                        className="h-4 w-4 shrink-0"
                        style={{ color: 'var(--brand-accent)' }}
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quick INR EMI Estimator */}
            {hasNumericPrice && (
              <div
                className="rounded-xl p-5"
                style={{
                  backgroundColor: 'var(--surface-bg)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calculator className="h-4 w-4" style={{ color: 'var(--brand-accent)' }} />
                    <span className="text-sm font-semibold">Indicative Financing Estimator</span>
                  </div>
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    @ {interestRate}% p.a.
                  </span>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="flex justify-between text-xs font-medium">
                      <span>Down Payment</span>
                      <span>{downPaymentPct}%</span>
                    </div>
                    <input
                      type="range"
                      min="15"
                      max="60"
                      step="5"
                      value={downPaymentPct}
                      onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                      className="mt-2 w-full accent-[var(--brand-accent)]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-medium">
                      <span>Loan Tenure</span>
                      <span>{tenureYears} yrs</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="30"
                      step="5"
                      value={tenureYears}
                      onChange={(e) => setTenureYears(Number(e.target.value))}
                      className="mt-2 w-full accent-[var(--brand-accent)]"
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Est. Monthly Outlay ({loanCr >= 1 ? `₹${loanCr.toFixed(2)} Cr` : `₹${Math.round(loanCr * 100)} L`} Loan)
                  </span>
                  <span className="font-display text-2xl font-semibold" style={{ color: 'var(--brand-accent)' }}>
                    ₹{emiLakhs} L / mo
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right sidebar inquiry form */}
          <div className="lg:col-span-5">
            <div
              className="rounded-2xl p-6"
              style={{
                backgroundColor: 'var(--surface-bg)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--brand-accent)' }}>
                <ShieldCheck className="h-4 w-4" />
                <span>{property.isSold ? 'Residence Acquired' : 'Private Dossier & Viewing'}</span>
              </div>
              <h3 className="mt-2 font-display text-2xl font-semibold">
                {property.isSold
                  ? 'Request Similar Residences'
                  : 'Arrange a Private Walkthrough'}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {property.isSold
                  ? `This residence has been sold. Leave your details to preview comparable off-market homes in ${property.city || 'Jaipur'}.`
                  : 'Receive floor plans, JDA patta summary, and preferred viewing slots from our Jaipur senior advisor.'}
              </p>

              {inquiryResult ? (
                <div
                  className="mt-5 rounded-xl p-5 text-center space-y-3"
                  style={{
                    backgroundColor: 'var(--surface-card)',
                    border: '1px solid var(--brand-accent)',
                  }}
                >
                  <CheckCircle2
                    className="mx-auto h-8 w-8"
                    style={{ color: 'var(--brand-accent)' }}
                  />
                  <div className="font-display text-xl font-semibold">
                    {inquiryResult.delivered ? 'Private Viewing Requested' : 'Viewing Request Ready'}
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {inquiryResult.delivered
                      ? `Thank you${visitorName ? `, ${visitorName}` : ''}. Your inquiry for ${property.title} has been saved for our Jaipur advisory desk.`
                      : `Send your prepared brief for ${property.title} directly via WhatsApp or Email below.`}
                  </p>

                  {!inquiryResult.delivered && (
                    <div className="grid gap-2 pt-1">
                      <a
                        href={inquiryResult.whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold text-white"
                        style={{ backgroundColor: 'var(--brand-primary)' }}
                      >
                        <MessageCircle className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                        Send via WhatsApp Now
                      </a>
                      <a
                        href={inquiryResult.mailtoUrl}
                        className="inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold"
                        style={{
                          border: '1px solid var(--brand-accent)',
                          color: 'var(--text-main)',
                        }}
                      >
                        <Mail className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                        Open in Email App
                      </a>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setInquiryResult(null)}
                    className="text-xs font-semibold underline cursor-pointer"
                    style={{ color: 'var(--brand-accent)' }}
                  >
                    Send another note
                  </button>
                </div>
              ) : (
                <form onSubmit={handleInquiry} className="mt-5 space-y-3">
                  <input
                    type="text"
                    required
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="Your Full Name"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--surface-card)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                  <input
                    type="tel"
                    required
                    value={visitorPhone}
                    onChange={(e) => setVisitorPhone(e.target.value)}
                    placeholder="Phone or WhatsApp (+91 ...)"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--surface-card)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                  <textarea
                    rows={3}
                    value={visitorNote}
                    onChange={(e) => setVisitorNote(e.target.value)}
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--surface-card)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                  {submitError && (
                    <p className="text-xs text-red-600">{submitError}</p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Calendar className="h-4 w-4" style={{ color: 'var(--brand-accent)' }} />
                    )}
                    {submitting
                      ? 'Sending...'
                      : property.isSold
                      ? 'Inquire About Similar Homes'
                      : 'Request Private Viewing'}
                  </button>
                </form>
              )}

              <div className="mt-5 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
                <a
                  href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                  className="flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold transition-colors"
                  style={{
                    border: '1px solid var(--brand-accent)',
                    color: 'var(--text-main)',
                  }}
                >
                  <PhoneCall className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                  Direct Desk: {contact.phone}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
