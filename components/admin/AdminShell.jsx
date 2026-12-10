'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ExternalLink, FileText, FolderKanban, Image as ImageIcon, LayoutDashboard, LayoutTemplate, LogOut, Menu, UserRound, X,
} from 'lucide-react';
import { api } from './api';
import { ToastProvider } from './Toast';
import ThemeToggle from '@/components/site/ThemeToggle';

const NAV = [
  { group: null, items: [{ href: '/admin', label: 'Overview', icon: LayoutDashboard }] },
  {
    group: 'Content',
    items: [
      { href: '/admin/projects', label: 'Projects', icon: FolderKanban },
      { href: '/admin/posts', label: 'Blog posts', icon: FileText },
      { href: '/admin/media', label: 'Media', icon: ImageIcon },
    ],
  },
  {
    group: 'Website',
    items: [
      { href: '/admin/site', label: 'Site content', icon: UserRound },
      { href: '/admin/layout-editor', label: 'Page layout', icon: LayoutTemplate },
    ],
  },
];

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [status, setStatus] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api('/status').then(setStatus).catch(() => {});
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.replace('/admin/login');
  };

  const active = (href) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <Brand />
        <button type="button" onClick={() => setOpen(false)} className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-raised hover:text-fg md:hidden" aria-label="Close menu">
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-3" aria-label="Admin">
        {NAV.map((sec) => (
          <div key={sec.group || 'main'}>
            {sec.group && <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">{sec.group}</p>}
            <ul className="space-y-0.5">
              {sec.items.map(({ href, label, icon: Icon }) => {
                const on = active(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={on ? 'page' : undefined}
                      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                        on ? 'bg-raised font-medium text-fg' : 'text-soft hover:bg-raised/70 hover:text-fg'
                      }`}
                    >
                      {on && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent" />}
                      <Icon size={17} strokeWidth={on ? 2.2 : 1.8} className={on ? 'text-accent' : 'text-muted group-hover:text-fg'} />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-3 border-t border-line p-3">
        <StatusBadge status={status} />
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-soft hover:bg-raised/70 hover:text-fg">
          <ExternalLink size={17} strokeWidth={1.8} className="text-muted" />
          View live site
        </a>
        <div className="flex items-center justify-between px-1">
          <button type="button" onClick={logout} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-soft hover:bg-raised/70 hover:text-fg">
            <LogOut size={16} strokeWidth={1.8} />
            Log out
          </button>
          <ThemeToggle up />
        </div>
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="min-h-screen bg-raised/50 md:grid md:grid-cols-[256px_1fr]">
        {/* Mobile top bar */}
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/90 px-4 backdrop-blur md:hidden">
          <Brand />
          <button type="button" onClick={() => setOpen(true)} className="grid h-9 w-9 place-items-center rounded-md border border-line text-soft" aria-label="Open menu" aria-expanded={open}>
            <Menu size={18} />
          </button>
        </div>

        {/* Desktop sidebar */}
        <aside className="hidden border-r border-line bg-bg md:sticky md:top-0 md:block md:h-screen">{sidebar}</aside>

        {/* Mobile drawer */}
        <AnimatePresence>
          {open && (
            <>
              <motion.div
                className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] md:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpen(false)}
              />
              <motion.aside
                className="fixed inset-y-0 left-0 z-50 w-[min(86vw,288px)] border-r border-line bg-bg shadow-2xl md:hidden"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                {sidebar}
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <main className="min-w-0">{children}</main>
      </div>
    </ToastProvider>
  );
}

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-fg text-bg">
        <span className="serif text-lg leading-none">S</span>
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold">Studio</span>
        <span className="block text-[11px] text-muted">Portfolio admin</span>
      </span>
    </Link>
  );
}

function StatusBadge({ status }) {
  if (!status) return <div className="h-[52px] animate-pulse rounded-lg bg-raised" />;
  const off = status.mode !== 'github' && !status.writable;
  const tone = off ? 'bg-gold' : 'bg-accent';
  return (
    <div className="rounded-lg border border-line bg-raised/50 px-3 py-2.5">
      <p className="flex items-center gap-2 text-xs font-medium">
        <span className="relative flex h-2 w-2">
          {!off && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${tone} opacity-60`} />}
          <span className={`relative inline-flex h-2 w-2 rounded-full ${tone}`} />
        </span>
        {status.mode === 'github' ? 'Publishing via GitHub' : status.writable ? 'Local mode' : 'Saving is off'}
      </p>
      <p className="mt-1 truncate text-[11px] text-muted" title={status.repo}>
        {status.mode === 'github' ? `${status.repo} · ${status.branch}` : status.writable ? 'Saves go to your files' : 'Add GITHUB_TOKEN on Vercel'}
      </p>
    </div>
  );
}

export function PageHead({ title, desc, actions, eyebrow }) {
  return (
    <div className="sticky top-14 z-20 border-b border-line bg-bg/85 backdrop-blur-md md:top-0">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 md:px-8">
        <div className="min-w-0">
          {eyebrow && <p className="mb-1 text-xs font-medium text-muted">{eyebrow}</p>}
          <h1 className="truncate text-2xl font-semibold tracking-[-0.02em]">{title}</h1>
          {desc && <p className="mt-1 text-sm text-muted">{desc}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

const BTN = {
  primary: 'bg-fg text-bg shadow-sm hover:bg-accent hover:text-accent-ink',
  accent: 'bg-accent text-accent-ink shadow-sm hover:opacity-90',
  ghost: 'border border-line bg-bg text-fg hover:border-fg/40 hover:bg-raised',
  danger: 'text-muted hover:bg-accent/10 hover:text-accent',
};
export const buttonCls = (variant = 'primary', className = '') =>
  `inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-all active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${BTN[variant]} ${className}`;

export function Button({ children, variant = 'primary', icon: Icon, className = '', ...rest }) {
  return (
    <button type="button" className={buttonCls(variant, className)} {...rest}>
      {Icon && <Icon size={16} strokeWidth={2} />}
      {children}
    </button>
  );
}

export function Card({ title, desc, icon: Icon, actions, children, flush }) {
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-bg shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      {(title || desc) && (
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-start gap-3">
            {Icon && (
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-raised text-soft">
                <Icon size={16} />
              </span>
            )}
            <div>
              {title && <h2 className="text-sm font-semibold">{title}</h2>}
              {desc && <p className="mt-0.5 text-xs text-muted">{desc}</p>}
            </div>
          </div>
          {actions}
        </header>
      )}
      <div className={flush ? '' : 'space-y-4 p-5'}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, title, desc, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && (
        <span className="grid h-12 w-12 place-items-center rounded-full bg-raised text-muted">
          <Icon size={22} />
        </span>
      )}
      <p className="mt-4 text-sm font-medium">{title}</p>
      {desc && <p className="mt-1 max-w-sm text-sm text-muted">{desc}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
