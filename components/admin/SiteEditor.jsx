'use client';
import { useEffect, useState } from 'react';
import { Button, Card, PageHead } from './AdminShell';
import { FileField, ImageField, LinkList, Repeater, Select, Tags, Text, TextArea, Toggle } from './fields';
import { useSite } from './useSite';

const SECTIONS = [
  { id: 'profile', label: 'Profile' },
  { id: 'hero', label: 'Intro' },
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'credentials', label: 'Training' },
  { id: 'skills', label: 'Skills' },
  { id: 'principles', label: 'How I work' },
  { id: 'showcase', label: 'Systems' },
  { id: 'cv', label: 'CV' },
  { id: 'blog', label: 'Blog' },
  { id: 'work', label: 'Work page' },
  { id: 'contact', label: 'Contact' },
  { id: 'nav', label: 'Menu' },
  { id: 'footer', label: 'Footer' },
  { id: 'socials', label: 'Links' },
  { id: 'seo', label: 'SEO' },
];

const EMPHASIS_HINT = 'Wrap words in *asterisks* to set them in the italic accent style.';

export default function SiteEditor() {
  const { site, error, saving, dirty, patch, field, save } = useSite();
  const loaded = Boolean(site);
  const [active, setActive] = useState('profile');

  // Links like /admin/site#blog arrive before the form exists.
  useEffect(() => {
    if (loaded && window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [loaded]);

  // Highlight the section currently in view in the side menu.
  useEffect(() => {
    if (!loaded) return;
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-30% 0px -60% 0px' }
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [loaded]);

  if (error) return <p className="mx-auto max-w-6xl px-5 py-10 text-accent md:px-8">{error}</p>;
  if (!site) return <p className="mx-auto max-w-6xl px-5 py-10 text-sm text-muted md:px-8">Loading…</p>;

  const { profile = {}, hero = {}, about = {}, contact = {}, seo = {}, showcase, blog, work, footer, cv } = site;

  return (
    <>
      <PageHead
        title="Site content"
        desc={
          dirty ? (
            <span className="inline-flex items-center gap-1.5 text-gold">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" /> You have unsaved changes.
            </span>
          ) : (
            'Everything outside projects and posts.'
          )
        }
        actions={
          <Button onClick={save} disabled={saving || !dirty}>
            {saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}
          </Button>
        }
      />
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-8 md:px-8 lg:grid-cols-[160px_1fr]">
        <nav className="hidden lg:block" aria-label="Sections">
          <ul className="sticky top-32 space-y-0.5 border-l border-line text-sm">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className={`-ml-px block border-l-2 px-3 py-1.5 transition-colors ${active === s.id ? 'border-accent font-medium text-fg' : 'border-transparent text-muted hover:text-fg'}`}
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-6">
          <Section id="profile" title="Profile" desc="Your name, photo and availability, used across the whole site.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Text label="Full name" value={profile.name} onChange={field('profile', 'name')} />
              <Text label="Short name" hint="Logo and footer wordmark" value={profile.shortName} onChange={field('profile', 'shortName')} />
              <Text label="Role" value={profile.role} onChange={field('profile', 'role')} />
              <Text label="Location" value={profile.location} onChange={field('profile', 'location')} />
              <Text label="Email" type="email" value={profile.email} onChange={field('profile', 'email')} />
              <Text label="Time zone" hint="IANA name, e.g. Asia/Dhaka" value={profile.timezone} onChange={field('profile', 'timezone')} />
            </div>
            <FileField label="CV file" hint="Upload a PDF or paste a link. Clear it to hide the CV." value={profile.resumeUrl} onChange={field('profile', 'resumeUrl')} />
            <Toggle label="Available for work" hint="Shows the orange dot and availability line" checked={profile.available} onChange={field('profile', 'available')} />
            <Text label="Availability line" value={profile.availability} onChange={field('profile', 'availability')} />
            <ImageField label="Photo" hint="Portrait, about 4:5. Used in the intro." value={profile.photo} onChange={field('profile', 'photo')} />
          </Section>

          <Section id="hero" title="Intro" desc="The first thing visitors read.">
            <Text label="Small line above the headline" value={hero.eyebrow} onChange={field('hero', 'eyebrow')} />
            <TextArea label="Headline" rows={2} value={hero.headline} onChange={field('hero', 'headline')} />
            <TextArea label="Introduction" rows={3} value={hero.intro} onChange={field('hero', 'intro')} />
            <Tags label="Words spelled by the code wall" hint="Short words work best" value={hero.words} onChange={field('hero', 'words')} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Text label="Main button" value={hero.primaryLabel} onChange={field('hero', 'primaryLabel')} />
              <Text label="Main button link" placeholder="#work or https://…" value={hero.primaryUrl} onChange={field('hero', 'primaryUrl')} />
              <Text label="Second button" hint="Clear it to remove the button" value={hero.secondaryLabel} onChange={field('hero', 'secondaryLabel')} />
              <Text label="Second button link" value={hero.secondaryUrl} onChange={field('hero', 'secondaryUrl')} />
            </div>
          </Section>

          <Section id="about" title="About" desc="Your story, in a few short paragraphs.">
            <TextArea label="Heading" hint={EMPHASIS_HINT} rows={2} value={about.heading} onChange={field('about', 'heading')} />
            <TextArea label="Body" hint="Leave an empty line between paragraphs." rows={10} value={about.body} onChange={field('about', 'body')} />
            <Repeater
              label="Quick facts"
              items={about.facts || []}
              onChange={field('about', 'facts')}
              blank={{ label: '', value: '' }}
              itemLabel={(f) => f.label}
              render={(f, set) => (
                <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                  <Text label="Label" value={f.label} onChange={(v) => set({ label: v })} />
                  <Text label="Value" value={f.value} onChange={(v) => set({ value: v })} />
                </div>
              )}
            />
          </Section>

          <Section id="experience" title="Experience" desc="Your path so far, newest first.">
            <Repeater
              items={site.experience || []}
              onChange={(v) => patch('experience', v)}
              blank={{ period: '', title: '', org: '', description: '', tags: [] }}
              itemLabel={(x) => [x.period, x.title].filter(Boolean).join(' · ')}
              render={(x, set) => (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
                    <Text label="When" placeholder="2026" value={x.period} onChange={(v) => set({ period: v })} />
                    <Text label="Title" value={x.title} onChange={(v) => set({ title: v })} />
                  </div>
                  <Text label="Organisation" value={x.org} onChange={(v) => set({ org: v })} />
                  <TextArea label="What you did" rows={3} value={x.description} onChange={(v) => set({ description: v })} />
                  <Toggle label="Paid job (listed on the CV preview)" checked={!!x.job} onChange={(v) => set({ job: v })} />
                  <Tags label="Tags" value={x.tags} onChange={(v) => set({ tags: v })} />
                </div>
              )}
            />
          </Section>

          <Section id="credentials" title="Training and leadership" desc="Shown after your experience, with the languages you speak.">
            <Repeater
              items={site.credentials || []}
              onChange={(v) => patch('credentials', v)}
              blank={{ kind: 'training', period: '', title: '', org: '', points: [] }}
              itemLabel={(x) => [x.period, x.title].filter(Boolean).join(' · ')}
              render={(x, set) => (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
                    <Text label="When" value={x.period} onChange={(v) => set({ period: v })} />
                    <Text label="Title" value={x.title} onChange={(v) => set({ title: v })} />
                  </div>
                  <Text label="Organisation" value={x.org} onChange={(v) => set({ org: v })} />
                  <TextArea label="Points" hint="One per line" rows={3} value={(x.points || []).join('\n')} onChange={(v) => set({ points: v.split('\n') })} />
                  <Toggle label="Leadership role" checked={x.kind === 'leadership'} onChange={(v) => set({ kind: v ? 'leadership' : 'training' })} />
                </div>
              )}
            />
            <Tags label="Languages you speak" value={site.languages || []} onChange={(v) => patch('languages', v)} />
          </Section>

          <Section id="skills" title="Skills" desc="Grouped lists. The first dozen also scroll across the homepage.">
            <Repeater
              items={site.skills || []}
              onChange={(v) => patch('skills', v)}
              blank={{ group: '', items: [] }}
              itemLabel={(g) => g.group}
              render={(g, set) => (
                <div className="space-y-3">
                  <Text label="Group" value={g.group} onChange={(v) => set({ group: v })} />
                  <Tags label="Skills" value={g.items} onChange={(v) => set({ items: v })} />
                </div>
              )}
            />
          </Section>

          <Section id="principles" title="How I work" desc="Three short promises shown under your experience.">
            <Repeater
              items={site.principles || []}
              onChange={(v) => patch('principles', v)}
              blank={{ title: '', text: '' }}
              itemLabel={(p) => p.title}
              render={(p, set) => (
                <div className="space-y-3">
                  <Text label="Title" value={p.title} onChange={(v) => set({ title: v })} />
                  <TextArea label="Text" rows={2} value={p.text} onChange={(v) => set({ text: v })} />
                </div>
              )}
            />
          </Section>

          <Section id="showcase" title="How my systems run" desc="The run view on the homepage and the numbers under it.">
            <Repeater
              label="Projects"
              items={showcase.pipelines || []}
              onChange={field('showcase', 'pipelines')}
              blank={{ file: '', slug: '', input: '', stages: [], result: '' }}
              itemLabel={(p) => p.file}
              render={(p, set) => (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Text label="Tab name" hint="Each tab needs its own" value={p.file} onChange={(v) => set({ file: v })} />
                    <Text label="Project slug" hint="For the case study link" value={p.slug} onChange={(v) => set({ slug: v })} />
                    <Text label="Input" value={p.input} onChange={(v) => set({ input: v })} />
                    <Text label="Result" value={p.result} onChange={(v) => set({ result: v })} />
                  </div>
                  <Repeater
                    label="Stages"
                    items={p.stages || []}
                    onChange={(v) => set({ stages: v })}
                    blank={{ title: '', text: '' }}
                    itemLabel={(s) => s.title}
                    render={(s, setStage) => (
                      <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                        <Text label="Stage" value={s.title} onChange={(v) => setStage({ title: v })} />
                        <Text label="What happens" value={s.text} onChange={(v) => setStage({ text: v })} />
                      </div>
                    )}
                  />
                </div>
              )}
            />
            <Repeater
              label="Numbers"
              items={showcase.metrics || []}
              onChange={field('showcase', 'metrics')}
              blank={{ value: 0, label: '', prefix: '', suffix: '', decimals: 0 }}
              itemLabel={(m) => m.label}
              render={(m, set) => (
                <div className="grid gap-3 sm:grid-cols-4">
                  <Text label="Before" placeholder="<" value={m.prefix} onChange={(v) => set({ prefix: v })} />
                  <Text label="Number" type="number" step="any" value={m.value} onChange={(v) => set({ value: v })} />
                  <Text label="After" placeholder="+" value={m.suffix} onChange={(v) => set({ suffix: v })} />
                  <Text label="Decimals" type="number" min="0" max="6" value={m.decimals} onChange={(v) => set({ decimals: v })} />
                  <Text label="Label" className="sm:col-span-4" value={m.label} onChange={(v) => set({ label: v })} />
                </div>
              )}
            />
          </Section>

          <Section id="cv" title="CV" desc="The CV file itself is under Profile.">
            <Tags label="Projects on the CV preview" hint="Project slugs, e.g. sobuj-bd" value={cv.projects} onChange={field('cv', 'projects')} />
            <Repeater
              label="Education"
              items={cv.education || []}
              onChange={field('cv', 'education')}
              blank={{ title: '', org: '', period: '' }}
              itemLabel={(x) => x.title}
              render={(x, set) => (
                <div className="grid gap-3 sm:grid-cols-3">
                  <Text label="Degree" value={x.title} onChange={(v) => set({ title: v })} />
                  <Text label="School" value={x.org} onChange={(v) => set({ org: v })} />
                  <Text label="When" value={x.period} onChange={(v) => set({ period: v })} />
                </div>
              )}
            />
          </Section>

          <Section id="blog" title="Blog" desc="The blog page, and the blog section on the homepage. Write posts under Blog posts.">
            <TextArea label="Blog page heading" hint={EMPHASIS_HINT} rows={2} value={blog.heading} onChange={field('blog', 'heading')} />
            <TextArea label="Blog page text" rows={2} value={blog.text} onChange={field('blog', 'text')} />
            <Tags label="What you write about" value={blog.topics} onChange={field('blog', 'topics')} />
            <Text label="Title above planned posts" value={blog.upcomingTitle} onChange={field('blog', 'upcomingTitle')} />
            <Repeater
              label="Planned posts"
              items={blog.upcoming || []}
              onChange={field('blog', 'upcoming')}
              blank={{ title: '', topic: '' }}
              itemLabel={(u) => u.title}
              render={(u, set) => (
                <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
                  <Text label="Title" value={u.title} onChange={(v) => set({ title: v })} />
                  <Text label="Small line" value={u.topic} onChange={(v) => set({ topic: v })} />
                </div>
              )}
            />
          </Section>

          <Section id="work" title="Work page" desc="The top of the page that lists every project.">
            <TextArea label="Heading" hint={EMPHASIS_HINT} rows={2} value={work.heading} onChange={field('work', 'heading')} />
            <TextArea label="Text" rows={2} value={work.text} onChange={field('work', 'text')} />
          </Section>

          <Section id="socials" title="Links" desc="Shown in the footer and contact section, and used for search engines.">
            <Repeater
              items={site.socials || []}
              onChange={(v) => patch('socials', v)}
              blank={{ label: '', url: 'https://', handle: '' }}
              itemLabel={(s) => s.label}
              render={(s, set) => (
                <div className="grid gap-3 sm:grid-cols-3">
                  <Text label="Name" placeholder="GitHub" value={s.label} onChange={(v) => set({ label: v })} />
                  <Text label="URL" value={s.url} onChange={(v) => set({ url: v })} />
                  <Text label="Handle" placeholder="@username" value={s.handle} onChange={(v) => set({ handle: v })} />
                </div>
              )}
            />
          </Section>

          <Section id="contact" title="Contact" desc="The closing section of the homepage.">
            <TextArea label="Heading" rows={2} value={contact.heading} onChange={field('contact', 'heading')} />
            <TextArea label="Text" rows={2} value={contact.text} onChange={field('contact', 'text')} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Text label="Label above the topics" value={contact.topicLabel} onChange={field('contact', 'topicLabel')} />
              <Text label="Send button" value={contact.buttonLabel} onChange={field('contact', 'buttonLabel')} />
              <Text label="Title after sending" value={contact.successTitle} onChange={field('contact', 'successTitle')} />
              <Text label="Text after sending" value={contact.successText} onChange={field('contact', 'successText')} />
            </div>
            <Repeater
              label="Topics"
              items={contact.topics || []}
              onChange={field('contact', 'topics')}
              blank={{ label: '', placeholder: '' }}
              itemLabel={(t) => t.label}
              render={(t, set) => (
                <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                  <Text label="Topic" value={t.label} onChange={(v) => set({ label: v })} />
                  <Text label="Hint in the message box" value={t.placeholder} onChange={(v) => set({ placeholder: v })} />
                </div>
              )}
            />
            <Text label="Title above the steps" value={contact.stepsTitle} onChange={field('contact', 'stepsTitle')} />
            <Repeater
              label="Steps"
              items={contact.steps || []}
              onChange={field('contact', 'steps')}
              blank={{ title: '', text: '' }}
              itemLabel={(s) => s.title}
              render={(s, set) => (
                <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                  <Text label="Title" value={s.title} onChange={(v) => set({ title: v })} />
                  <Text label="Text" value={s.text} onChange={(v) => set({ text: v })} />
                </div>
              )}
            />
          </Section>

          <Section id="nav" title="Menu" desc="Links at the top of every page. Links to hidden sections are left out.">
            <LinkList items={site.nav} onChange={(v) => patch('nav', v)} />
          </Section>

          <Section id="footer" title="Footer" desc="The bottom of every page.">
            <TextArea label="Line under your name" hint="Empty shows your role" rows={2} value={footer.tagline} onChange={field('footer', 'tagline')} />
            <Text label="Small note" value={footer.note} onChange={field('footer', 'note')} />
            <Toggle label="Show the large name" checked={footer.showWordmark} onChange={field('footer', 'showWordmark')} />
            <Toggle label="Show your local time" checked={footer.showTime} onChange={field('footer', 'showTime')} />
            <Repeater
              label="Columns"
              items={footer.columns || []}
              onChange={field('footer', 'columns')}
              blank={{ title: '', source: 'links', links: [] }}
              itemLabel={(c) => c.title}
              render={(c, set) => (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Text label="Title" value={c.title} onChange={(v) => set({ title: v })} />
                    <Select
                      label="Fill automatically with"
                      value={c.source}
                      onChange={(v) => set({ source: v })}
                      options={[
                        { value: 'links', label: 'Nothing, only my links' },
                        { value: 'projects', label: 'Featured projects' },
                        { value: 'posts', label: 'Latest posts' },
                        { value: 'socials', label: 'Links (GitHub, LinkedIn…)' },
                      ]}
                    />
                  </div>
                  <LinkList label="Links" items={c.links || []} onChange={(v) => set({ links: v })} />
                </div>
              )}
            />
          </Section>

          <Section id="seo" title="SEO and sharing" desc="How the site appears on Google and in link previews.">
            <Text label="Page title" value={seo.title} onChange={field('seo', 'title')} />
            <TextArea
              label="Description"
              hint={`${(seo.description || '').length} / 160 characters`}
              rows={2}
              value={seo.description}
              onChange={field('seo', 'description')}
            />
            <Text label="Site URL" value={seo.url} onChange={field('seo', 'url')} />
            <ImageField label="Share image" hint="1200 × 630 px" value={seo.ogImage} onChange={field('seo', 'ogImage')} />
            <SearchPreview title={seo.title} url={seo.url} description={seo.description} />
          </Section>
        </div>
      </div>
    </>
  );
}

function Section({ id, title, desc, children }) {
  return (
    <div id={id} className="scroll-mt-28">
      <Card title={title} desc={desc}>
        {children}
      </Card>
    </div>
  );
}

function SearchPreview({ title, url, description }) {
  return (
    <div className="rounded-lg border border-line p-4">
      <p className="mb-2 text-[11px] uppercase tracking-wider text-muted">Google preview</p>
      <p className="truncate text-xs text-soft">{(url || '').replace(/^https?:\/\//, '')}</p>
      <p className="mt-0.5 truncate text-lg text-[#1a0dab] dark:text-[#8ab4f8]">{title}</p>
      <p className="line-clamp-2 text-sm text-soft">{description}</p>
    </div>
  );
}
