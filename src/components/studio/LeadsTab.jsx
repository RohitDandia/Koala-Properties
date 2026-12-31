import { useState, useEffect } from 'react';
import {
  PhoneCall,
  MessageCircle,
  MailCheck,
  Download,
  Upload,
  RotateCcw,
  Loader2,
  HardDrive,
  AlertTriangle,
} from 'lucide-react';
import { getLocalLeads } from '../../utils/formService';
import {
  deleteAdminLead,
  fetchAdminLeads,
  runDryRunMediaAudit,
} from '../../utils/authService';

export default function LeadsTab({
  isOpen,
  config,
  onUpdateConfig,
  onResetConfig,
  onAuthExpired,
}) {
  const [leads, setLeads] = useState([]);
  const [loadingLeads, setLoadingLeads] = useState(Boolean(isOpen));
  const [leadError, setLeadError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [mediaAudit, setMediaAudit] = useState(null);
  const [auditingMedia, setAuditingMedia] = useState(false);
  const [auditError, setAuditError] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    fetchAdminLeads()
      .then((res) => {
        if (!active) return;
        if (res.unauthorized) {
          onAuthExpired?.();
          return;
        }
        const cloudLeads = Array.isArray(res.leads) ? res.leads : [];
        const localLeads = getLocalLeads();
        const merged = [...cloudLeads];
        localLeads.forEach((loc) => {
          if (!merged.some((c) => c.id === loc.id)) merged.push(loc);
        });
        setLeads(merged);
      })
      .catch(() => {
        if (active) setLeads(getLocalLeads());
      })
      .finally(() => {
        if (active) setLoadingLeads(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, onAuthExpired]);

  const handleDeleteLead = async (id) => {
    setLeadError('');
    const previous = leads;
    setLeads((prev) => prev.filter((l) => l.id !== id));
    try {
      await deleteAdminLead(id);
    } catch (err) {
      setLeads(previous);
      setLeadError(err?.message || 'Unable to delete lead.');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'koala-site-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(String(e.target?.result || '{}'));
        if (parsed && parsed.brand && parsed.listings) {
          onUpdateConfig(parsed);
        }
      } catch {
        // Ignore invalid JSON file
      }
    };
    reader.readAsText(file);
  };

  const handleRunMediaAudit = async () => {
    setAuditingMedia(true);
    setAuditError('');
    try {
      const report = await runDryRunMediaAudit();
      setMediaAudit(report);
    } catch (err) {
      setAuditError(err?.message || 'Could not inspect Blob storage.');
    } finally {
      setAuditingMedia(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Leads Inbox */}
      <div
        className="rounded-xl p-4 space-y-3"
        style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
            Buyer &amp; Seller Inquiries Inbox ({leads.length})
          </div>
          {loadingLeads && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        </div>
        {leadError && <p className="text-xs text-red-600">{leadError}</p>}
        {leads.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            No inquiries yet. Every viewing request, consultation, and seller listing submitted on your website is saved privately here.
          </p>
        ) : (
          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {leads.map((lead) => (
              <div
                key={lead.id}
                className="rounded-lg p-3 text-xs space-y-1.5"
                style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    {lead.name || 'Guest'} · {lead.phone || 'No Phone'}
                  </span>
                  <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: 'var(--brand-accent-soft)' }}>
                    {lead.leadType || 'Inquiry'}
                  </span>
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {lead.residence || lead.locality || ''}{' '}
                  {lead.expectedPrice ? `· ${lead.expectedPrice}` : lead.budget ? `· ${lead.budget}` : ''}
                </div>
                {lead.message && <p className="text-[11px]">{lead.message}</p>}
                <div className="flex items-center gap-3 pt-1">
                  {lead.phone && (
                    <>
                      <a
                        href={`tel:${String(lead.phone).replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1 font-semibold underline"
                        style={{ color: 'var(--brand-accent)' }}
                      >
                        <PhoneCall className="h-3 w-3" /> Call
                      </a>
                      <a
                        href={`https://wa.me/${String(lead.phone).replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold underline"
                        style={{ color: 'var(--brand-accent)' }}
                      >
                        <MessageCircle className="h-3 w-3" /> WhatsApp
                      </a>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteLead(lead.id)}
                    className="ml-auto text-[11px] text-red-500 underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Contact Details */}
      <div className="grid sm:grid-cols-2 gap-3.5">
        {[
          { key: 'phone', label: 'Phone Number' },
          { key: 'email', label: 'Email Address' },
          { key: 'whatsapp', label: 'WhatsApp Number (digits)' },
          { key: 'instagram', label: 'Instagram Handle' },
        ].map((field) => (
          <div key={field.key}>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              {field.label}
            </label>
            <input
              type="text"
              value={config.contact[field.key]}
              onChange={(e) =>
                onUpdateConfig({
                  ...config,
                  contact: { ...config.contact, [field.key]: e.target.value },
                })
              }
              className="w-full rounded-xl px-3.5 py-2 text-sm outline-none"
              style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
        ))}
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
          Office Address
        </label>
        <input
          type="text"
          value={config.contact.address}
          onChange={(e) =>
            onUpdateConfig({
              ...config,
              contact: { ...config.contact, address: e.target.value },
            })
          }
          className="w-full rounded-xl px-3.5 py-2 text-sm outline-none"
          style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
        />
      </div>

      {/* Web3Forms Key */}
      <div
        className="rounded-xl p-3.5 space-y-2.5"
        style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
          <MailCheck className="h-3.5 w-3.5" />
          Email Lead Delivery (Web3Forms Optional)
        </div>
        <input
          type="text"
          value={config.formIntegration?.web3formsAccessKey || ''}
          onChange={(e) =>
            onUpdateConfig({
              ...config,
              formIntegration: {
                ...(config.formIntegration || {}),
                provider: 'web3forms',
                web3formsAccessKey: e.target.value,
              },
            })
          }
          placeholder="Paste free Web3Forms Access Key (optional)..."
          className="w-full rounded-lg px-3 py-2 text-xs outline-none"
          style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
        />
        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Leads are already saved automatically to your Inbox above. Optionally paste a free Web3Forms key to also receive email alerts at {config.contact.email}.
        </p>
      </div>

      {/* Dry-Run Media Storage Audit */}
      <div
        className="rounded-xl p-3.5 space-y-2.5"
        style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
            <HardDrive className="h-3.5 w-3.5" />
            Orphaned Media Audit (Dry-Run Only)
          </div>
          <button
            type="button"
            onClick={handleRunMediaAudit}
            disabled={auditingMedia}
            className="rounded-full px-3 py-1 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            {auditingMedia ? 'Scanning...' : 'Scan Blob Storage'}
          </button>
        </div>
        {auditError && <p className="text-xs text-red-600">{auditError}</p>}
        {mediaAudit && (
          <div className="rounded-lg p-2.5 text-[11px] space-y-1" style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}>
            <div>
              Total uploaded blobs: <strong>{mediaAudit.totalBlobs}</strong> · Referenced:{' '}
              <strong>{mediaAudit.referencedCount}</strong> · Unused/Orphaned:{' '}
              <strong>{mediaAudit.orphanedCount}</strong> (
              {(mediaAudit.totalOrphanedBytes / (1024 * 1024)).toFixed(2)} MB)
            </div>
            {mediaAudit.orphanedBlobs.slice(0, 5).map((b) => (
              <div key={b.url} className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {b.pathname} ({Math.round((b.size || 0) / 1024)} KB)
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Export / Import / Protected Reset Defaults */}
      <div className="pt-3 border-t space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="grid sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Download className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            Export JSON
          </button>
          <label
            className="flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--surface-bg)',
              border: '1px solid var(--brand-accent)',
            }}
          >
            <Upload className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            Import JSON
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => handleImportJson(e.target.files?.[0])}
            />
          </label>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--surface-bg)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>
        </div>

        {confirmReset && (
          <div className="rounded-xl border border-amber-400 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2.5">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
              <div>
                <strong>Confirm Reset Defaults:</strong> Resetting clears your local customizations and restores factory defaults. If you click <em>Publish Changes Live</em> afterward, it will overwrite the published Vercel website configuration.
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-full border border-amber-300 bg-white px-3.5 py-1.5 font-semibold text-amber-950 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetConfig();
                  setConfirmReset(false);
                }}
                className="rounded-full bg-[#8B2635] px-4 py-1.5 font-semibold text-white cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
