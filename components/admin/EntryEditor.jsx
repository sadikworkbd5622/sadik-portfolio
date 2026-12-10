'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, savedMessage } from './api';
import { ChevronLeft, ExternalLink } from 'lucide-react';
import { Button, Card, PageHead, buttonCls } from './AdminShell';
import { StatusPill } from './EntryList';
import { CONFIG } from './collections';
import { ImageField, Select, Tags, Text, TextArea, Toggle } from './fields';
import MarkdownEditor from './MarkdownEditor';
import { useToast } from './Toast';
import { useEditorKeys } from './useEditor';

const slugify = (s = '') =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

export default function EntryEditor({ collection, slug: initialSlug }) {
  const cfg = CONFIG[collection];
  const isNew = initialSlug === 'new';
  const router = useRouter();
  const toast = useToast();

  const [data, setData] = useState(isNew ? cfg.blank() : null);
  const [body, setBody] = useState(isNew ? cfg.template : '');
  const [slug, setSlug] = useState(isNew ? '' : initialSlug);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isNew) return;
    api(`/${collection}/${initialSlug}`)
      .then(({ slug: _s, body: b, ...rest }) => {
        setData({ ...cfg.blank(), ...rest });
        setBody(b || '');
      })
      .catch((e) => setError(e.message));
  }, [collection, initialSlug, isNew, cfg]);

  const set = (patch) => {
    setData((d) => ({ ...d, ...patch }));
    setDirty(true);
    if (patch.title !== undefined && !slugTouched) setSlug(slugify(patch.title));
  };

  const save = async (statusOverride) => {
    if (saving || !data) return;
    if (!data.title?.trim()) return toast('Give it a title first.', 'error');
    const finalSlug = slug || slugify(data.title);
    setSaving(true);
    try {
      const payload = { slug: finalSlug, data: { ...data, status: statusOverride || data.status }, body };
      const r = isNew
        ? await api(`/${collection}`, { method: 'POST', body: payload })
        : await api(`/${collection}/${initialSlug}`, { method: 'PUT', body: payload });
      if (statusOverride) setData((d) => ({ ...d, status: statusOverride }));
      setDirty(false);
      toast(savedMessage(r));
      if (isNew || finalSlug !== initialSlug) router.replace(`/admin/${collection}/${finalSlug}`);
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirm(`Delete "${data.title}"? This can't be undone from here.`)) return;
    try {
      const r = await api(`/${collection}/${initialSlug}`, { method: 'DELETE' });
      toast(r.mode === 'github' ? 'Deleted. The live site updates in about a minute.' : 'Deleted.');
      setDirty(false);
      router.replace(`/admin/${collection}`);
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  useEditorKeys({ dirty, onSave: () => save() });

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-10 md:px-8">
        <p className="text-accent">{error}</p>
        <Link href={`/admin/${collection}`} className="mt-4 inline-block text-sm underline">Back</Link>
      </div>
    );
  }
  if (!data) return <div className="mx-auto max-w-6xl px-5 py-10 text-sm text-muted md:px-8">Loading…</div>;

  const isDraft = data.status === 'draft';

  return (
    <>
      <PageHead
        eyebrow={
          <Link href={`/admin/${collection}`} className="inline-flex items-center gap-1 hover:text-fg">
            <ChevronLeft size={14} /> {cfg.title}
          </Link>
        }
        title={isNew ? `New ${cfg.singular}` : data.title || 'Untitled'}
        desc={
          <span className="flex items-center gap-2">
            <StatusPill draft={isDraft} />
            {dirty && (
              <span className="inline-flex items-center gap-1.5 text-xs text-gold">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Unsaved changes
              </span>
            )}
          </span>
        }
        actions={
          <>
            {!isNew && !isDraft && (
              <a href={`${cfg.publicPath}/${initialSlug}`} target="_blank" rel="noreferrer" className={buttonCls('danger', 'hidden sm:inline-flex')}>
                <ExternalLink size={15} /> View
              </a>
            )}
            {isDraft ? (
              <>
                <Button variant="ghost" onClick={() => save('draft')} disabled={saving}>Save draft</Button>
                <Button onClick={() => save('published')} disabled={saving}>{saving ? 'Saving…' : 'Publish'}</Button>
              </>
            ) : (
              <>
                <Button variant="ghost" onClick={() => save('draft')} disabled={saving}>Unpublish</Button>
                <Button onClick={() => save()} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
              </>
            )}
          </>
        }
      />

      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-8 md:px-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-6">
          <input
            value={data.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Title"
            aria-label="Title"
            className="serif w-full bg-transparent text-4xl leading-tight outline-none placeholder:text-muted/50 md:text-5xl"
          />
          {collection === 'projects' ? (
            <TextArea label="One-line summary" hint="Shown in the project list and at the top of the case study." rows={2} value={data.summary} onChange={(v) => set({ summary: v })} />
          ) : (
            <TextArea label="Excerpt" hint="Shown in the post list, search results and social previews." rows={2} value={data.excerpt} onChange={(v) => set({ excerpt: v })} />
          )}
          <MarkdownEditor
            label={collection === 'projects' ? 'Case study' : 'Post'}
            value={body}
            onChange={(v) => {
              setBody(v);
              setDirty(true);
            }}
          />
        </div>

        <aside className="space-y-4">
          <Card title="Details">
            <Text
              label="URL slug"
              hint={`${cfg.publicPath}/${slug || '…'}`}
              value={slug}
              onChange={(v) => {
                setSlug(slugify(v));
                setSlugTouched(true);
                setDirty(true);
              }}
            />
            {collection === 'projects' ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Text label="Year" value={data.year} onChange={(v) => set({ year: v })} />
                  <Text label="Order" type="number" hint="Lower comes first" value={data.order} onChange={(v) => set({ order: v })} />
                </div>
                <Text label="Category" placeholder="Full-stack" value={data.category} onChange={(v) => set({ category: v })} />
                <Text label="Your role" placeholder="Solo, full-stack" value={data.role} onChange={(v) => set({ role: v })} />
                <Text label="Context" placeholder="Hackathon, course project…" hint="Optional label, e.g. Final-year project" value={data.context} onChange={(v) => set({ context: v })} />
                <Tags label="Tech stack" value={data.tech} onChange={(v) => set({ tech: v })} />
                <Toggle label="Featured" hint="Show on the homepage" checked={data.featured} onChange={(v) => set({ featured: v })} />
              </>
            ) : (
              <>
                <Text label="Date" type="date" value={data.date} onChange={(v) => set({ date: v })} />
                <Tags label="Tags" value={data.tags} onChange={(v) => set({ tags: v })} />
                <Toggle label="Lead post" hint="Show it first on the blog and homepage" checked={data.featured} onChange={(v) => set({ featured: v })} />
              </>
            )}
            <Select
              label="Status"
              value={data.status}
              onChange={(v) => set({ status: v })}
              options={[{ value: 'published', label: 'Published' }, { value: 'draft', label: 'Draft (hidden)' }]}
            />
          </Card>

          <Card title="Cover image">
            <ImageField label="Image" hint="16:9 works best. Max 4 MB." value={data.cover} onChange={(v) => set({ cover: v })} />
          </Card>

          {collection === 'projects' && (
            <Card title="Links">
              <Text label="Live site" placeholder="https://" value={data.live} onChange={(v) => set({ live: v })} />
              <Text label="Source code" placeholder="https://github.com/…" value={data.github} onChange={(v) => set({ github: v })} />
            </Card>
          )}

          {!isNew && (
            <Button variant="danger" onClick={remove} className="w-full">
              Delete this {cfg.singular}
            </Button>
          )}
          <p className="text-center text-xs text-muted">Tip: ⌘/Ctrl + S saves.</p>
        </aside>
      </div>
    </>
  );
}
