import { useState } from 'react';
import { Lock, Loader2, ShieldAlert, LogIn } from 'lucide-react';
import { loginAdmin } from '../../utils/authService';

export default function AdminLoginView({ configured = true, onAuthenticated }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setSubmitting(true);
    setError('');
    try {
      const result = await loginAdmin(username.trim(), password);
      if (result?.authenticated) {
        setPassword('');
        onAuthenticated({
          checked: true,
          authenticated: true,
          configured: result.configured !== false,
          localMode: Boolean(result.localMode),
        });
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div
        className="w-full max-w-md rounded-2xl p-6 space-y-5 shadow-lg"
        style={{
          backgroundColor: 'var(--surface-bg)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--brand-accent-soft)' }}
          >
            <Lock className="h-5 w-5" style={{ color: 'var(--brand-accent)' }} />
          </div>
          <div>
            <div
              className="text-[10px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: 'var(--brand-accent)' }}
            >
              PROTECTED ACCESS
            </div>
            <h3 className="font-display text-2xl font-semibold">Owner Studio Sign-In</h3>
          </div>
        </div>

        {!configured && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Server authentication env vars (<code>ADMIN_PASSWORD</code> &amp;{' '}
              <code>ADMIN_SESSION_SECRET</code>) are not configured on Vercel yet. Configure them in
              Vercel Project Settings before publishing or viewing leads.
            </span>
          </div>
        )}

        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Sign in with your Owner Studio username and password to unlock live website editing,
          media uploads, and the private buyer &amp; seller leads inbox.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="owner-studio-username"
              className="block text-[10px] font-semibold uppercase tracking-wider mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Username
            </label>
            <input
              id="owner-studio-username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
              style={{
                backgroundColor: 'var(--surface-card)',
                border: '1px solid var(--border-subtle)',
              }}
            />
          </div>

          <div>
            <label
              htmlFor="owner-studio-password"
              className="block text-[10px] font-semibold uppercase tracking-wider mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Owner Password
            </label>
            <input
              id="owner-studio-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter Owner Studio password"
              className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
              style={{
                backgroundColor: 'var(--surface-card)',
                border: '1px solid var(--border-subtle)',
              }}
            />
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting || !configured}
            className="flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50 cursor-pointer"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogIn className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            )}
            <span>{submitting ? 'Signing In...' : 'Sign In to Owner Studio'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
