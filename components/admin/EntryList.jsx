'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronRight, FileText, FolderKanban, ImageOff, Plus, Search, SearchX, Star, X } from 'lucide-react';
import { api, previewSrc, savedMessage } from './api';
import { Button, EmptyState, PageHead, buttonCls } from './AdminShell';
import { CONFIG } from './collections';
import { useToast } from './Toast';
import { useEditorKeys } from './useEditor';

export default function EntryList({ collection }) {
  const cfg = CONFIG[collection];
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const searchRef = useRef(null);

  const [moved, setMoved] = useState(false);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  useEditorKeys({ dirty: moved, onSave: () => moved && saveOrder() });

  // "/" focuses search, like most dashboards.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const sorted = (list) => [...list].sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || String(b.year).localeCompare(String(a.year)));
  // Moving past hidden rows would be confusing, so only in the full list.
  const canMove = collection === 'projects' && filter === 'all' && !q;
  const move = (i, d) => {
    const next = sorted(items);
    if (!next[i + d]) return;
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setItems(next.map((x, n) => ({ ...x, order: n + 1 })));
    setMoved(true);
  };
  const saveOrder = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const r = await api(`/${collection}`, { method: 'PUT', body: { order: sorted(items).map((x) => x.slug) } });
      setMoved(false);
      toast(savedMessage(r));
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    api(`/${collection}`).then(setItems).catch((e) => setError(e.message));
  }, [collection]);

  const counts = useMemo(() => {
    const c = { all: items?.length ?? 0, published: 0, draft: 0 };
    for (const i of items || []) c[(i.status || 'published') === 'draft' ? 'draft' : 'published']++;
    return c;
  }, [items]);

  const shown = useMemo(() => {
    if (!items) return [];
    let list = collection === 'posts' ? [...items].sort((a, b) => String(b.date).localeCompare(String(a.date))) : sorted(items);
    if (filter !== 'all') list = list.filter((i) => (i.status || 'published') === filter);
    if (q) list = list.filter((i) => `${i.title} ${i.slug} ${(i.tags || i.tech || []).join(' ')}`.toLowerCase().includes(q.toLowerCase()));
    return list;
  }, [items, q, filter, collection]);

  const Icon = collection === 'posts' ? FileText : FolderKanban;
  const newLink = (
    <Link href={`/admin/${collection}/new`} className={buttonCls('primary')}>
      <Plus size={16} /> New {cfg.singular}
    </Link>
  );

  return (
    <>
      <PageHead
        title={cfg.title}
        desc={cfg.desc}
        actions={
          <>
            {moved && (
              <Button variant="accent" onClick={saveOrder} disabled={saving}>
                {saving ? 'Saving…' : 'Save new order'}
              </Button>
            )}
            {newLink}
          </>
        }
      />
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="tablist" aria-label="Filter by status" className="inline-flex rounded-lg border border-line bg-bg p-1 text-sm">
            {[
              ['all', 'All'],
              ['published', 'Live'],
              ['draft', 'Drafts'],
            ].map(([f, label]) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={`flex items-center gap-2 rounded-md px-3 py-1.5 transition-colors ${filter === f ? 'bg-raised font-medium text-fg shadow-sm' : 'text-muted hover:text-fg'}`}
              >
                {label}
                <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${filter === f ? 'bg-bg text-fg' : 'bg-raised text-muted'}`}>{counts[f]}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setQ('')}
              placeholder={`Search ${cfg.title.toLowerCase()}…`}
              aria-label={`Search ${cfg.title.toLowerCase()}`}
              className="h-10 w-full rounded-lg border border-line bg-bg pl-9 pr-10 text-sm outline-none transition-colors placeholder:text-muted/70 focus:border-fg/40 focus:ring-4 focus:ring-accent/10"
            />
            {q ? (
              <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-fg">
                <X size={14} />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 font-mono text-[10px] text-muted sm:block">/</kbd>
            )}
          </div>
        </div>

        {canMove && items?.length > 1 && (
          <p className="mb-3 text-xs text-muted">Use the arrows to change the order projects appear on the site, then save.</p>
        )}

        {error && <p className="rounded-xl border border-gold/40 bg-gold/5 p-4 text-sm text-fg">{error}</p>}
        {!items && !error && <ListSkeleton />}
        {items && (
          <div className="overflow-hidden rounded-xl border border-line bg-bg shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            {shown.length === 0 &&
              (items.length === 0 ? (
                <EmptyState icon={Icon} title={`No ${cfg.title.toLowerCase()} yet`} desc={cfg.desc} action={newLink} />
              ) : (
                <EmptyState
                  icon={SearchX}
                  title="Nothing matches"
                  desc="Try a different search or filter."
                  action={<Button variant="ghost" onClick={() => { setQ(''); setFilter('all'); }}>Clear filters</Button>}
                />
              ))}
            {shown.map((item, i) => (
              <div key={item.slug} className="group flex items-center border-b border-line transition-colors last:border-b-0 hover:bg-raised/50">
                {canMove && (
                  <span className="flex flex-col pl-2 text-muted">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${item.title} up`} className="rounded p-1 hover:bg-raised hover:text-fg disabled:opacity-25">
                      <ArrowUp size={14} />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === shown.length - 1} aria-label={`Move ${item.title} down`} className="rounded p-1 hover:bg-raised hover:text-fg disabled:opacity-25">
                      <ArrowDown size={14} />
                    </button>
                  </span>
                )}
                <Link href={`/admin/${collection}/${item.slug}`} className="flex min-w-0 flex-1 items-center gap-4 px-4 py-3.5 sm:px-5">
                  {item.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewSrc(item.cover)} alt="" className="h-12 w-16 shrink-0 rounded-md border border-line bg-raised object-cover" />
                  ) : (
                    <span className="grid h-12 w-16 shrink-0 place-items-center rounded-md border border-dashed border-line text-muted/60">
                      <ImageOff size={16} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 truncate font-medium">
                      <span className="truncate">{item.title || 'Untitled'}</span>
                      {item.featured && <Star size={13} className="shrink-0 fill-gold text-gold" aria-label="Featured" />}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                      <span className="font-mono">/{collection === 'posts' ? 'blog' : 'work'}/{item.slug}</span>
                      <span aria-hidden>·</span>
                      <span>{collection === 'posts' ? item.date : item.year}</span>
                      <span aria-hidden className="hidden sm:inline">·</span>
                      <span className="hidden sm:inline">{Number(item.words || 0).toLocaleString('en')} words</span>
                    </p>
                  </div>
                  <StatusPill draft={item.status === 'draft'} />
                  <ChevronRight size={16} className="hidden shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-fg sm:block" />
                </Link>
              </div>
            ))}
          </div>
        )}
        {items && shown.length > 0 && (
          <p className="mt-3 text-xs text-muted">
            Showing {shown.length} of {items.length}
          </p>
        )}
      </div>
    </>
  );
}

export function StatusPill({ draft }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${draft ? 'border-line bg-raised text-muted' : 'border-accent/25 bg-accent/10 text-accent'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${draft ? 'bg-muted' : 'bg-accent'}`} />
      {draft ? 'Draft' : 'Live'}
    </span>
  );
}

function ListSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-bg">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line px-5 py-3.5 last:border-b-0">
          <span className="h-12 w-16 animate-pulse rounded-md bg-raised" />
          <span className="flex-1 space-y-2">
            <span className="block h-4 w-1/3 animate-pulse rounded bg-raised" />
            <span className="block h-3 w-1/2 animate-pulse rounded bg-raised" />
          </span>
          <span className="h-5 w-12 animate-pulse rounded-full bg-raised" />
        </div>
      ))}
    </div>
  );
}
