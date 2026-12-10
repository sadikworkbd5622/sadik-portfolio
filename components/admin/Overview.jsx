'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight, Check, ChevronRight, FileText, FolderKanban, GitCommitHorizontal, History, LayoutTemplate, PencilLine,
  Plus, ShieldCheck, TriangleAlert, UserRound,
} from 'lucide-react';
import { api } from './api';
import { Card, PageHead } from './AdminShell';

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Dhaka' }).format(new Date()));
  if (h < 5) return 'Working late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const relTime = (iso) => {
  if (!iso) return '';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (s < 3600) return rtf.format(-Math.max(1, Math.round(s / 60)), 'minute');
  if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
  return rtf.format(-Math.round(s / 86400), 'day');
};

const today = () => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Dhaka' }).format(new Date());

export default function Overview() {
  const [status, setStatus] = useState(null);
  const [projects, setProjects] = useState(null);
  const [posts, setPosts] = useState(null);
  const [activity, setActivity] = useState(null);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');

  useEffect(() => {
    setDate(today());
    api('/status').then(setStatus).catch(() => {});
    api('/projects').then(setProjects).catch(() => setProjects([]));
    api('/posts').then(setPosts).catch(() => setPosts([]));
    api('/site').then((d) => setName(d.profile?.shortName || '')).catch(() => {});
    api('/activity').then(setActivity).catch(() => setActivity({ items: [] }));
  }, []);

  const count = (list, st) => (list ? list.filter((i) => (i.status || 'published') === st).length : null);
  const drafts = [...(projects || []).map((p) => ({ ...p, c: 'projects' })), ...(posts || []).map((p) => ({ ...p, c: 'posts' }))].filter(
    (i) => i.status === 'draft'
  );
  const sec = status?.security;
  const checks = sec
    ? [
        { ok: sec.password === 'scrypt', label: 'Password stored as an scrypt hash', fix: 'Run npm run studio:setup and use ADMIN_PASSWORD_HASH.' },
        { ok: sec.twoFactor, label: 'Two-factor sign-in (TOTP)', fix: 'Add ADMIN_TOTP_SECRET from npm run studio:setup.' },
        { ok: sec.strongSecret, label: 'Session key is 32+ characters', fix: 'Add ADMIN_SECRET from npm run studio:setup.' },
        { ok: status.mode === 'github' || !sec.production, label: 'Publishing through GitHub', fix: 'Add GITHUB_TOKEN and GITHUB_REPO on Vercel.' },
      ]
    : [];
  const done = checks.filter((c) => c.ok).length;
  const words = [...(projects || []), ...(posts || [])].reduce((n, i) => n + (Number(i.words) || 0), 0);

  return (
    <>
      <PageHead
        eyebrow={date || ' '}
        title={`${greeting()}${name ? `, ${name}` : ''}`}
        desc="Here's what's happening on your site."
        actions={
          <>
            <Link href="/admin/projects/new" className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-bg px-4 text-sm font-medium hover:border-fg/40 hover:bg-raised">
              <Plus size={16} /> Project
            </Link>
            <Link href="/admin/posts/new" className="inline-flex h-9 items-center gap-2 rounded-lg bg-fg px-4 text-sm font-medium text-bg shadow-sm hover:bg-accent hover:text-accent-ink">
              <PencilLine size={16} /> Write a post
            </Link>
          </>
        }
      />
      <div className="mx-auto max-w-6xl space-y-6 px-5 py-8 md:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={FolderKanban} label="Live projects" value={count(projects, 'published')} sub={projects ? `${projects.length} total` : null} href="/admin/projects" />
          <Stat icon={FileText} label="Live posts" value={count(posts, 'published')} sub={posts ? `${posts.length} total` : null} href="/admin/posts" />
          <Stat icon={PencilLine} label="Drafts" value={projects && posts ? drafts.length : null} sub={drafts.length ? 'Waiting to be published' : 'All caught up'} />
          <Stat icon={History} label="Words written" value={projects && posts ? words.toLocaleString('en') : null} sub="Across projects and posts" />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            <Card title="Quick actions" desc="Jump straight to the things you do most." flush>
              <div className="grid gap-px bg-line sm:grid-cols-2">
                <Action icon={PencilLine} href="/admin/posts/new" title="Write a post" desc="Markdown, images and drafts" />
                <Action icon={FolderKanban} href="/admin/projects/new" title="Add a project" desc="Case study or archive entry" />
                <Action icon={UserRound} href="/admin/site" title="Edit site content" desc="Bio, experience, skills, links" />
                <Action icon={LayoutTemplate} href="/admin/layout-editor" title="Arrange the homepage" desc="Move, hide and add sections" />
              </div>
            </Card>

            <Card
              icon={GitCommitHorizontal}
              title="Recent changes"
              desc="Every save is a Git commit, so nothing is ever lost."
              flush
            >
              <ol className="px-5 py-2">
                {activity?.items?.map((a, i) => (
                  <li key={a.sha} className="relative flex gap-4">
                    <span className="relative flex w-3 justify-center">
                      <span className={`absolute top-0 w-px bg-line ${i === activity.items.length - 1 ? 'h-5' : 'h-full'}`} />
                      <span className={`relative mt-[15px] h-2.5 w-2.5 rounded-full border-2 border-bg ${i === 0 ? 'bg-accent' : 'bg-line'}`} />
                    </span>
                    <a href={a.url} target="_blank" rel="noreferrer" className="group flex min-w-0 flex-1 items-baseline justify-between gap-4 rounded-md py-2.5 text-sm">
                      <span className="truncate group-hover:text-accent">{a.message.replace(/^content: /, '')}</span>
                      <span className="shrink-0 text-xs text-muted">{relTime(a.date)}</span>
                    </a>
                  </li>
                ))}
              </ol>
              {activity && !activity.items?.length && (
                <p className="px-5 pb-5 text-sm text-muted">
                  {activity.mode === 'github' ? 'No changes yet.' : 'History appears here once publishing goes through GitHub.'}
                </p>
              )}
              {!activity && <Rows n={4} />}
            </Card>
          </div>

          <div className="space-y-6">
            <Card
              icon={ShieldCheck}
              title="Security"
              desc={`Sessions are encrypted and expire after ${sec?.sessionHours ?? 12} hours.`}
              flush
            >
              {sec ? (
                <>
                  <div className="px-5 pt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{done === checks.length ? 'Fully protected' : `${done} of ${checks.length} checks passed`}</span>
                      <span className="text-muted">{Math.round((done / checks.length) * 100)}%</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised">
                      <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${(done / checks.length) * 100}%` }} />
                    </div>
                  </div>
                  <ul className="space-y-1 p-3">
                    {checks.map((c) => (
                      <li key={c.label} className="flex items-start gap-3 rounded-lg px-2 py-2 text-sm">
                        <span className={`mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full ${c.ok ? 'bg-accent/15 text-accent' : 'bg-gold/15 text-gold'}`}>
                          {c.ok ? <Check size={12} strokeWidth={3} /> : <TriangleAlert size={11} strokeWidth={2.5} />}
                        </span>
                        <span className="min-w-0">
                          <span className={c.ok ? 'text-fg' : 'font-medium text-fg'}>{c.label}</span>
                          {!c.ok && <span className="mt-0.5 block text-xs text-muted">{c.fix}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <Rows n={4} />
              )}
            </Card>

            <Card icon={PencilLine} title="Drafts" desc={drafts.length ? 'Pick up where you left off.' : 'Nothing unfinished.'} flush>
              {drafts.length > 0 ? (
                <ul className="divide-y divide-line">
                  {drafts.map((d) => (
                    <li key={`${d.c}-${d.slug}`}>
                      <Link href={`/admin/${d.c}/${d.slug}`} className="group flex items-center gap-3 px-5 py-3 text-sm hover:bg-raised/60">
                        {d.c === 'posts' ? <FileText size={16} className="shrink-0 text-muted" /> : <FolderKanban size={16} className="shrink-0 text-muted" />}
                        <span className="min-w-0 flex-1 truncate">{d.title || 'Untitled'}</span>
                        <ChevronRight size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : projects && posts ? (
                <p className="px-5 py-4 text-sm text-muted">Every draft has been published. Nice work.</p>
              ) : (
                <Rows n={2} />
              )}
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}

function Stat({ icon: Icon, label, value, sub, href }) {
  const inner = (
    <>
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{label}</p>
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-raised text-soft transition-colors group-hover:bg-accent/10 group-hover:text-accent">
          <Icon size={16} />
        </span>
      </div>
      {value === null ? (
        <span className="mt-3 block h-8 w-16 animate-pulse rounded bg-raised" />
      ) : (
        <p className="mt-3 text-3xl font-semibold tracking-[-0.03em] tabular-nums">{value}</p>
      )}
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </>
  );
  const cls = 'group block rounded-xl border border-line bg-bg p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all';
  return href ? (
    <Link href={href} className={`${cls} hover:-translate-y-0.5 hover:border-fg/30 hover:shadow-md`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

function Action({ icon: Icon, href, title, desc }) {
  return (
    <Link href={href} className="group flex items-center gap-4 bg-bg p-5 transition-colors hover:bg-raised">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line text-soft transition-colors group-hover:border-accent/40 group-hover:bg-accent/10 group-hover:text-accent">
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="mt-0.5 block truncate text-xs text-muted">{desc}</span>
      </span>
      <ArrowRight size={16} className="shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-accent" />
    </Link>
  );
}

function Rows({ n }) {
  return (
    <div className="space-y-3 p-5">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="block h-4 animate-pulse rounded bg-raised" style={{ width: `${85 - i * 12}%` }} />
      ))}
    </div>
  );
}
