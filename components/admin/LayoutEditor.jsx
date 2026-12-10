'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CUSTOM_BLANK, SECTION_TYPES } from '@/lib/site-defaults';
import { Button, PageHead } from './AdminShell';
import { ImageField, Repeater, Text, TextArea, Toggle } from './fields';
import { useSite } from './useSite';

const EMPHASIS_HINT = 'Wrap words in *asterisks* to set them in the accent colour.';

// Every homepage section: drag to move, switch on or off, edit, add, remove.
export default function LayoutEditor() {
  const { site, error, saving, dirty, patch, save } = useSite();
  const [open, setOpen] = useState(null);
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);

  if (error) return <p className="mx-auto max-w-6xl px-5 py-10 text-accent md:px-8">{error}</p>;
  if (!site) return <p className="mx-auto max-w-6xl px-5 py-10 text-sm text-muted md:px-8">Loading…</p>;

  const list = site.layout;
  const set = (next) => patch('layout', next);
  const update = (i, p) => set(list.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const move = (from, to) => {
    if (from === to || to < 0 || to >= list.length) return;
    const next = [...list];
    next.splice(to, 0, next.splice(from, 1)[0]);
    set(next);
  };
  const add = () => {
    const id = `section-${crypto.randomUUID().slice(0, 8)}`;
    // New sections go just before Contact, or last.
    const at = list.findIndex((s) => s.id === 'contact');
    const next = [...list];
    next.splice(at < 0 ? list.length : at, 0, { ...structuredClone(CUSTOM_BLANK), id });
    set(next);
    setOpen(id);
  };
  const duplicate = (i) => {
    const id = `section-${crypto.randomUUID().slice(0, 8)}`;
    const next = [...list];
    next.splice(i + 1, 0, { ...structuredClone(list[i]), id, name: `${list[i].name} copy` });
    set(next);
    setOpen(id);
  };

  return (
    <>
      <PageHead
        title="Page layout"
        desc={dirty ? 'You have unsaved changes.' : 'What appears on your homepage, from top to bottom.'}
        actions={
          <>
            <Button variant="ghost" onClick={add}>Add section</Button>
            <Button onClick={save} disabled={saving || !dirty}>{saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}</Button>
          </>
        }
      />
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8">
        <p className="mb-4 text-sm text-muted">Drag a section by its handle, or use the arrows. Hidden sections keep their content, and menu links to them disappear.</p>
        <ol className="space-y-2">
          {list.map((s, i) => {
            const type = SECTION_TYPES[s.type];
            const custom = s.type === 'custom';
            const name = custom ? s.name || s.heading || 'Untitled section' : type?.name || s.id;
            const visible = s.visible !== false;
            const expanded = open === s.id;
            return (
              <li
                key={s.id}
                onDragOver={(e) => { if (drag !== null) { e.preventDefault(); setOver(i); } }}
                onDrop={(e) => { e.preventDefault(); if (drag !== null) move(drag, i); setDrag(null); setOver(null); }}
                className={`rounded-xl border bg-bg transition-colors ${over === i && drag !== null && drag !== i ? 'border-accent' : 'border-line'} ${drag === i ? 'opacity-40' : ''}`}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
                  <span
                    draggable
                    onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', s.id); setDrag(i); }}
                    onDragEnd={() => { setDrag(null); setOver(null); }}
                    title="Drag to move"
                    className="cursor-grab select-none px-1 text-muted hover:text-fg active:cursor-grabbing"
                    aria-hidden
                  >
                    ⠿
                  </span>
                  <span className="w-6 font-mono text-xs text-muted">{i + 1}</span>
                  <button type="button" onClick={() => setOpen(expanded ? null : s.id)} aria-expanded={expanded} className={`min-w-0 flex-1 truncate text-left text-sm font-medium ${visible ? '' : 'text-muted line-through'}`}>
                    {name}
                    {custom && <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-[11px] font-normal text-muted">Yours</span>}
                  </button>
                  <div className="flex items-center gap-1 text-xs">
                    <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move ${name} up`} className="rounded px-2.5 py-1.5 hover:bg-raised disabled:opacity-30">↑</button>
                    <button type="button" onClick={() => move(i, i + 1)} disabled={i === list.length - 1} aria-label={`Move ${name} down`} className="rounded px-2.5 py-1.5 hover:bg-raised disabled:opacity-30">↓</button>
                    <button type="button" onClick={() => update(i, { visible: !visible })} aria-label={`${visible ? 'Hide' : 'Show'} ${name}`} className="w-14 rounded px-2 py-1.5 hover:bg-raised">{visible ? 'Hide' : 'Show'}</button>
                    <button type="button" onClick={() => setOpen(expanded ? null : s.id)} className="w-14 rounded px-2 py-1.5 hover:bg-raised">{expanded ? 'Close' : 'Edit'}</button>
                  </div>
                </div>

                {expanded && (
                  <div className="space-y-4 border-t border-line p-5">
                    {custom ? (
                      <>
                        <Text label="Name" hint="Only you see this" value={s.name} onChange={(v) => update(i, { name: v })} />
                        <TextArea label="Heading" hint={EMPHASIS_HINT} rows={2} value={s.heading} onChange={(v) => update(i, { heading: v })} />
                        <TextArea label="Text" hint="Markdown works here: **bold**, - lists, [links](https://…)" rows={5} value={s.text} onChange={(v) => update(i, { text: v })} />
                        <ImageField label="Picture" hint="Optional. Sits beside the text." value={s.image} onChange={(v) => update(i, { image: v })} />
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Text label="Button text" value={s.buttonLabel} onChange={(v) => update(i, { buttonLabel: v })} />
                          <Text label="Button link" placeholder="https://… or /#contact" value={s.buttonUrl} onChange={(v) => update(i, { buttonUrl: v })} />
                        </div>
                        <Repeater
                          label="Cards"
                          items={s.items || []}
                          onChange={(v) => update(i, { items: v })}
                          blank={{ title: '', text: '' }}
                          itemLabel={(c) => c.title}
                          render={(c, setCard) => (
                            <div className="space-y-3">
                              <Text label="Title" value={c.title} onChange={(v) => setCard({ title: v })} />
                              <TextArea label="Text" rows={2} value={c.text} onChange={(v) => setCard({ text: v })} />
                            </div>
                          )}
                        />
                        <p className="text-xs text-muted">Link to this section from your menu with <code className="font-mono text-soft">/#{s.id}</code></p>
                        <div className="flex gap-2">
                          <Button variant="ghost" onClick={() => duplicate(i)}>Duplicate</Button>
                          <Button variant="danger" onClick={() => confirm(`Remove "${name}"?`) && set(list.filter((_, j) => j !== i))}>Remove section</Button>
                        </div>
                      </>
                    ) : (
                      <>
                        {type?.fields.includes('heading') && <TextArea label="Heading" hint={EMPHASIS_HINT} rows={2} value={s.heading} onChange={(v) => update(i, { heading: v })} />}
                        {type?.fields.includes('text') && <TextArea label="Text" rows={2} value={s.text} onChange={(v) => update(i, { text: v })} />}
                        {type && <Link href={type.editHref} className="inline-block text-sm underline underline-offset-4 hover:text-accent">Edit the content of this section</Link>}
                        <Toggle label="Show on the homepage" checked={visible} onChange={(v) => update(i, { visible: v })} />
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <button type="button" onClick={add} className="mt-3 w-full rounded-xl border border-dashed border-line px-4 py-4 text-sm text-soft hover:border-fg hover:text-fg">
          Add a section
        </button>
      </div>
    </>
  );
}
