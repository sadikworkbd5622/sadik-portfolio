'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CloudUpload, Copy, ExternalLink, FileText, ImageIcon, Search, Trash2, Upload } from 'lucide-react';
import { api, previewSrc, upload } from './api';
import { Button, EmptyState, PageHead } from './AdminShell';
import { useToast } from './Toast';

export default function MediaLibrary() {
  const toast = useToast();
  const ref = useRef(null);
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [q, setQ] = useState('');

  const load = () => api('/upload').then(setItems).catch((e) => { setItems([]); toast(e.message, 'error'); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const add = async (files) => {
    files = files.filter((f) => f.type.startsWith('image/') || f.type === 'application/pdf');
    if (!files.length) return toast('Only images and PDFs can be uploaded.', 'error');
    setBusy(true);
    try {
      // One at a time: each upload is its own commit.
      for (const f of files) await upload(f);
      toast(files.length > 1 ? `${files.length} files uploaded.` : 'Uploaded.');
    } catch (e) {
      toast(e.message, 'error');
    }
    await load();
    setBusy(false);
  };
  const copy = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      toast('Path copied to clipboard.');
    } catch {
      toast('Could not copy.', 'error');
    }
  };
  const remove = async (url) => {
    if (!confirm(`Delete ${url.replace('/uploads/', '')}? Pages that use it will show a broken image.`)) return;
    try {
      await api('/upload', { method: 'DELETE', body: { url } });
      setItems((l) => l.filter((x) => x !== url));
      toast('Deleted.');
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const shown = useMemo(() => (items || []).filter((u) => u.toLowerCase().includes(q.toLowerCase())), [items, q]);
  const dropProps = {
    onDragOver: (e) => { e.preventDefault(); setDrag(true); },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false); },
    onDrop: (e) => { e.preventDefault(); setDrag(false); if (!busy) add([...e.dataTransfer.files]); },
  };

  return (
    <>
      <PageHead
        title="Media"
        desc="Images and PDFs used across your site."
        actions={<Button icon={Upload} onClick={() => ref.current?.click()} disabled={busy}>{busy ? 'Uploading…' : 'Upload files'}</Button>}
      />
      <input ref={ref} type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={(e) => { const f = [...e.target.files]; e.target.value = ''; if (f.length) add(f); }} />
      <div className="mx-auto max-w-6xl space-y-6 px-5 py-8 md:px-8" {...dropProps}>
        <button
          type="button"
          onClick={() => ref.current?.click()}
          disabled={busy}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
            drag ? 'border-accent bg-accent/5' : 'border-line bg-bg hover:border-fg/30 hover:bg-raised/40'
          }`}
        >
          <span className={`grid h-11 w-11 place-items-center rounded-full ${drag ? 'bg-accent/15 text-accent' : 'bg-raised text-muted'}`}>
            <CloudUpload size={20} className={busy ? 'animate-bounce' : ''} />
          </span>
          <span className="text-sm font-medium">{busy ? 'Uploading…' : drag ? 'Drop to upload' : 'Drag files here, or click to browse'}</span>
          <span className="text-xs text-muted">PNG, JPG, WebP, GIF, SVG or PDF</span>
        </button>

        {items && items.length > 0 && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted">{items.length} {items.length === 1 ? 'file' : 'files'}</p>
            <div className="relative w-full max-w-xs">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by file name…"
                aria-label="Search media"
                className="h-10 w-full rounded-lg border border-line bg-bg pl-9 pr-3 text-sm outline-none placeholder:text-muted/70 focus:border-fg/40 focus:ring-4 focus:ring-accent/10"
              />
            </div>
          </div>
        )}

        {!items && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="overflow-hidden rounded-xl border border-line bg-bg">
                <span className="block aspect-[4/3] animate-pulse bg-raised" />
                <span className="m-3 block h-3 w-2/3 animate-pulse rounded bg-raised" />
              </li>
            ))}
          </ul>
        )}
        {items?.length === 0 && (
          <div className="rounded-xl border border-line bg-bg">
            <EmptyState icon={ImageIcon} title="No media yet" desc="Upload a picture above, or paste one straight into a post while writing." />
          </div>
        )}
        {items?.length > 0 && shown.length === 0 && <p className="py-10 text-center text-sm text-muted">No files match “{q}”.</p>}

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {shown.map((url) => {
            const name = url.replace('/uploads/', '');
            return (
              <li key={url} className="group overflow-hidden rounded-xl border border-line bg-bg shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-md">
                <div className="relative aspect-[4/3] bg-raised">
                  {url.endsWith('.pdf') ? (
                    <span className="grid h-full place-items-center text-muted">
                      <span className="flex flex-col items-center gap-2">
                        <FileText size={28} />
                        <span className="font-mono text-xs">PDF</span>
                      </span>
                    </span>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewSrc(url)} alt={name} loading="lazy" className="h-full w-full object-contain p-2" />
                  )}
                  <div className="absolute inset-x-0 top-0 flex justify-end gap-1.5 p-2 opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                    <IconBtn label="Copy path" onClick={() => copy(url)}><Copy size={14} /></IconBtn>
                    <IconBtn label="Open" href={previewSrc(url)}><ExternalLink size={14} /></IconBtn>
                    <IconBtn label="Delete" onClick={() => remove(url)} danger><Trash2 size={14} /></IconBtn>
                  </div>
                </div>
                <p className="truncate border-t border-line px-3 py-2.5 font-mono text-xs text-soft" title={name}>{name}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

function IconBtn({ label, onClick, href, danger, children }) {
  const cls = `grid h-8 w-8 place-items-center rounded-lg border border-line bg-bg/95 text-soft shadow-sm backdrop-blur transition-colors ${danger ? 'hover:text-gold' : 'hover:text-accent'}`;
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" aria-label={label} title={label} className={cls}>{children}</a>
  ) : (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={cls}>{children}</button>
  );
}
