'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, LoaderCircle, ShieldCheck, TriangleAlert } from 'lucide-react';

export default function LoginForm() {
  const [info, setInfo] = useState(null);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);
  const pwRef = useRef(null);

  useEffect(() => {
    fetch('/api/admin/login', { cache: 'no-store' })
      .then((r) => r.json())
      .then(setInfo)
      .catch(() => setInfo({ configured: false }));
    pwRef.current?.focus();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password, code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Sign-in failed.');
        setShake((s) => s + 1);
        setCode('');
        return;
      }
      const next = new URLSearchParams(window.location.search).get('next');
      // Only follow redirects that stay inside the admin.
      window.location.replace(next && /^\/admin(\/[\w\-/]*)?$/.test(next) ? next : '/admin');
    } catch {
      setError('Network error. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const input =
    'w-full rounded-lg border border-line bg-bg px-3.5 py-2.5 text-[15px] text-fg outline-none transition-[border-color,box-shadow] placeholder:text-muted/60 focus:border-fg/40 focus:ring-4 focus:ring-accent/10';

  return (
    <main className="grid min-h-screen bg-bg md:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-fg p-12 text-bg md:flex md:flex-col md:justify-between">
        <p className="font-mono text-xs uppercase tracking-[0.1em] opacity-60">Studio · Private</p>
        <div>
          <p className="serif text-6xl leading-[0.95]">
            Write, edit, <span className="serif-em text-bg">publish.</span>
          </p>
          <p className="mt-6 max-w-sm text-sm leading-relaxed opacity-70">
            Everything on the site is managed from here. Changes are committed to GitHub and go live in about a minute.
          </p>
        </div>
        <ul className="space-y-1.5 font-mono text-[11px] opacity-50">
          <li>AES-256-GCM encrypted sessions</li>
          <li>scrypt password hashing · optional TOTP 2FA</li>
          <li>Strict CSP · SameSite=Strict cookies</li>
        </ul>
      </section>

      <section className="flex items-center justify-center px-6 py-16">
        <motion.form
          key={shake}
          onSubmit={submit}
          animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
          transition={{ duration: 0.4 }}
          className="w-full max-w-sm"
        >
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-fg text-bg shadow-sm">
            <Lock size={20} />
          </span>
          <h1 className="mt-6 text-2xl font-semibold tracking-[-0.02em]">Welcome back</h1>
          <p className="mt-1.5 text-sm text-muted">Sign in to Studio to manage your portfolio.</p>

          {info && !info.configured && (
            <div className="mt-6 flex gap-3 rounded-xl border border-gold/40 bg-gold/5 p-4 text-sm leading-relaxed text-soft">
              <TriangleAlert size={18} className="mt-0.5 shrink-0 text-gold" />
              <p>
                The admin isn&apos;t set up yet. Run <code className="font-mono text-xs">npm run studio:setup</code> and add the
                values it prints to your environment variables, then redeploy.
              </p>
            </div>
          )}

          <label className="mt-8 block">
            <span className="mb-1.5 block text-xs font-medium text-soft">Password</span>
            <div className="relative">
              <input
                ref={pwRef}
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${input} pr-16`}
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-2 my-auto grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-raised hover:text-fg"
              >
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          {info?.twoFactor && (
            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-medium text-soft">6-digit code from your authenticator app</span>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className={`${input} font-mono tracking-[0.4em]`}
                placeholder="••••••"
              />
            </label>
          )}

          {error && (
            <p role="alert" className="mt-4 flex items-start gap-2 rounded-lg bg-gold/10 px-3 py-2.5 text-sm text-fg">
              <TriangleAlert size={16} className="mt-0.5 shrink-0 text-gold" />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || (info && !info.configured)}
            className="group mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-fg text-sm font-medium text-bg shadow-sm transition-all hover:bg-accent hover:text-accent-ink active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50"
          >
            {busy ? (
              <>
                <LoaderCircle size={16} className="animate-spin" /> Checking…
              </>
            ) : (
              <>
                Sign in <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted">
            <ShieldCheck size={14} /> Encrypted, time-limited session
          </p>

          <a href="/" className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted hover:text-fg">
            <ArrowLeft size={13} /> Back to the site
          </a>
        </motion.form>
      </section>
    </main>
  );
}
