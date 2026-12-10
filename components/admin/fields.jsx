'use client';
import { useRef, useState } from 'react';
import { previewSrc, upload } from './api';
import { useToast } from './Toast';

export const inputCls =
  'w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg placeholder:text-muted/70 transition-[border-color,box-shadow] hover:border-fg/25 focus:border-fg/40 focus:outline-none focus:ring-4 focus:ring-accent/10';

export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-medium text-soft">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Text({ label, hint, value, onChange, className, ...rest }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <input className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />
    </Field>
  );
}

export function TextArea({ label, hint, value, onChange, rows = 4, className, ...rest }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <textarea className={`${inputCls} resize-y leading-relaxed`} rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />
    </Field>
  );
}

export function Select({ label, value, onChange, options, className }) {
  return (
    <Field label={label} className={className}>
      <select className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </Field>
  );
}

export function Toggle({ label, hint, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-md border border-line px-3 py-2.5">
      <div>
        <p className="text-sm text-fg">{label}</p>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={!!checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? 'bg-accent' : 'bg-line'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-bg shadow transition-transform duration-300 ${checked ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}

// Comma or Enter separated chips, e.g. tech stack or tags.
export function Tags({ label, hint, value = [], onChange, placeholder = 'Type and press Enter' }) {
  const [draft, setDraft] = useState('');
  const list = Array.isArray(value) ? value : [];
  const add = (raw) => {
    const items = raw.split(',').map((s) => s.trim()).filter(Boolean).filter((s) => !list.includes(s));
    if (items.length) onChange([...list, ...items]);
    setDraft('');
  };
  return (
    <Field label={label} hint={hint}>
      <div className={`${inputCls} flex flex-wrap items-center gap-1.5 py-1.5`}>
        {list.map((t, i) => (
          <span key={t} className="inline-flex items-center gap-1 rounded bg-raised px-2 py-0.5 text-xs">
            {t}
            <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(list.filter((_, j) => j !== i))} className="text-muted hover:text-accent">
              ×
            </button>
          </span>
        ))}
        <input
          className="min-w-[8rem] flex-1 bg-transparent py-0.5 outline-none"
          value={draft}
          placeholder={list.length ? '' : placeholder}
          onChange={(e) => (e.target.value.endsWith(',') ? add(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add(draft);
            } else if (e.key === 'Backspace' && !draft && list.length) {
              onChange(list.slice(0, -1));
            }
          }}
          onBlur={() => draft && add(draft)}
        />
      </div>
    </Field>
  );
}

export function ImageField({ label, hint, value, onChange }) {
  const ref = useRef(null);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);

  const pick = async (file) => {
    if (!file) return;
    setBusy(true);
    setPreview(URL.createObjectURL(file));
    try {
      const r = await upload(file);
      onChange(r.url);
      toast('Image uploaded.');
    } catch (e) {
      toast(e.message, 'error');
      setPreview(null);
    } finally {
      setBusy(false);
    }
  };

  const src = preview || previewSrc(value);
  return (
    <Field label={label} hint={hint}>
      <div
        className="flex items-center gap-3"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files?.[0]);
        }}
      >
        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded border border-line bg-raised">
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" className="h-full w-full object-cover" onError={(e) => (e.currentTarget.style.opacity = 0.2)} />
          ) : (
            <span className="grid h-full place-items-center text-[10px] text-muted">No image</span>
          )}
          {busy && <span className="absolute inset-0 grid place-items-center bg-bg/70 text-xs">Uploading…</span>}
        </div>
        <div className="flex-1 space-y-2">
          <input className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="/uploads/… or https://…" />
          <div className="flex gap-2">
            <button type="button" onClick={() => ref.current?.click()} className="rounded border border-line px-2.5 py-1 text-xs hover:border-fg">
              Upload
            </button>
            {value && (
              <button type="button" onClick={() => { onChange(''); setPreview(null); }} className="rounded px-2.5 py-1 text-xs text-muted hover:text-accent">
                Remove
              </button>
            )}
          </div>
        </div>
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      </div>
    </Field>
  );
}

// A PDF or any other file that is linked to rather than shown.
export function FileField({ label, hint, value, onChange }) {
  const ref = useRef(null);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const pick = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      onChange((await upload(file)).url);
      toast('File uploaded. Save to use it.');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <Text label={label} hint={hint} value={value} onChange={onChange} placeholder="/uploads/… or https://…" />
      <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="mt-2 rounded border border-line px-2.5 py-1 text-xs hover:border-fg">
        {busy ? 'Uploading…' : 'Upload PDF'}
      </button>
      <input ref={ref} type="file" accept="application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; pick(f); }} />
    </div>
  );
}

export function LinkList({ label, items = [], onChange }) {
  return (
    <Repeater
      label={label}
      items={items}
      onChange={onChange}
      blank={{ label: '', href: '' }}
      itemLabel={(l) => l.label}
      render={(l, set) => (
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label="Text" value={l.label} onChange={(v) => set({ label: v })} />
          <Text label="Link" placeholder="/blog, /#contact or https://…" value={l.href} onChange={(v) => set({ href: v })} />
        </div>
      )}
    />
  );
}

// A list of objects you can add to, remove from and reorder.
export function Repeater({ label, items = [], onChange, blank, render, itemLabel }) {
  const update = (i, patch) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div>
      {label && <p className="mb-2 text-xs font-medium text-soft">{label}</p>}
      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={i} className="rounded-lg border border-line bg-bg p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="truncate font-mono text-xs text-muted">
                {String(i + 1).padStart(2, '0')} · {itemLabel?.(item) || 'Untitled'}
              </p>
              <div className="flex shrink-0 gap-1 text-xs">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded px-2 py-1 hover:bg-raised disabled:opacity-30" aria-label="Move up">↑</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="rounded px-2 py-1 hover:bg-raised disabled:opacity-30" aria-label="Move down">↓</button>
                <button
                  type="button"
                  onClick={() => confirm('Remove this item?') && onChange(items.filter((_, j) => j !== i))}
                  className="rounded px-2 py-1 text-muted hover:text-accent"
                >
                  Remove
                </button>
              </div>
            </div>
            {render(item, (patch) => update(i, patch))}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange([...items, structuredClone(blank)])}
        className="mt-3 rounded-md border border-dashed border-line px-3 py-2 text-xs text-soft hover:border-fg hover:text-fg"
      >
        + Add
      </button>
    </div>
  );
}
