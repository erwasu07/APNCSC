import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  Bookmark,
  MapPin,
  Files,
  Search,
  ArrowUpRight,
  ArrowRight,
  BriefcaseBusiness,
  IdCard,
  GraduationCap,
  FileText,
  BookOpen,
  Clock3,
  CircleCheck,
  X,
  Bell,
} from 'lucide-react';
import { type SarkariItem, isPublishedSarkariItem } from '../data/sarkariMeta';
import { buildHomepageFeedData } from '../utils/homepageFeed';
import { classifySarkariNotice } from '../utils/noticeClassification';
import {
  searchPortalApi,
  fetchSyncedSarkariPosts,
} from '../utils/postDataSync';
import { classicCss } from './classicStyle';

const postUrl = (p: SarkariItem) => '/post/' + encodeURIComponent(p.id);
const savedKey = 'csc_saved_posts';
function readSaved(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(savedKey) || '[]');
    return Array.isArray(saved)
      ? saved.filter((v) => typeof v === 'string')
      : [];
  } catch {
    return [];
  }
}
const navigation = [
  ['Home', '/'],
  ['Latest Jobs', '/jobs'],
  ['Admit Cards', '/jobs?tab=admit_cards'],
  ['Results', '/jobs?tab=results'],
  ['Answer Keys', '/jobs?tab=answer_keys'],
  ['Admissions', '/education'],
  ['Deadlines', '/deadlines'],
  ['CSC Services', '/services'],
];
type Result = { label: string; href: string };
export function ClassicHeader({
  route,
  onAlerts,
  unread = 0,
}: {
  route?: string;
  onAlerts?: () => void;
  unread?: number;
}) {
  const [pathname,query] = (route || '').split('?');
  const tab = new URLSearchParams(query).get('tab');
  const current = tab ? pathname + '?tab=' + tab : pathname;
  const modal = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  const [title, setTitle] = useState('');
  const [list, setList] = useState<Result[]>([]);
  const [status, setStatus] = useState('');
  async function show(term?: string) {
    const q = term?.trim();
    if (term !== undefined && !q) return;
    const ticket = ++request.current;
    setTitle(q ? 'Search results for “' + q + '”' : 'Saved notices');
    setList([]);
    setStatus('Loading…');
    modal.current?.showModal();
    try {
      let hits: Result[];
      if (q) {
        const r = await searchPortalApi(q);
        hits = [
          ...r.posts
            .filter(isPublishedSarkariItem)
            .map((p) => ({ label: p.title, href: postUrl(p) })),
          ...r.services.map((s) => ({
            label: s.name,
            href: '/service/' + encodeURIComponent(s.id),
          })),
          ...r.guides.map((g) => ({
            label: g.title,
            href: '/scheme/' + encodeURIComponent(g.id),
          })),
        ];
      } else {
        const saved = readSaved();
        const posts = saved.length
          ? await fetchSyncedSarkariPosts(false, { summary: true })
          : [];
        const index = new Map(
          posts.filter(isPublishedSarkariItem).map((p) => [p.id, p.title]),
        );
        hits = saved.map((id) => ({
          label: index.get(id) || id.replace(/-/g, ' '),
          href: '/post/' + encodeURIComponent(id),
        }));
      }
      if (ticket === request.current) {
        setList(hits);
        setStatus(
          hits.length
            ? ''
            : q
              ? 'No matches. Try a different keyword.'
              : 'Use the bookmark beside a notice to save it here.',
        );
      }
    } catch {
      if (ticket === request.current)
        setStatus('Unable to load notices. Please try again.');
    }
  }
  return (
    <>
      <style>{classicCss}</style>
      <header className="cd-classic ssr-site-header">
        <div className="cd-mast">
          <div className="cd-width">
            <span>
              <MapPin size={17} /> Jammu &amp; Kashmir
            </span>
            <a className="cd-brand" href="/">
              <svg
                width="86"
                height="86"
                viewBox="0 0 64 64"
                aria-hidden="true"
              >
                <circle
                  cx="32"
                  cy="32"
                  r="31"
                  fill="none"
                  stroke="#ffde96"
                  strokeWidth="1.6"
                />
                <path d="M19 28a13 13 0 0 1 26 0L32 33Z" fill="#ffda83" />
                <path
                  d="M11 26q13 0 21 8q8-8 21-8v15q-12 0-21 8q-9-8-21-8Z"
                  fill="white"
                />
                <path
                  d="M32 34v15M10 45q14 1 22 8q8-7 22-8"
                  stroke="#ffdb90"
                  strokeWidth="2"
                  fill="none"
                />
              </svg>
              <span>
                CSC DOST<small>WWW.CSCDOST.COM</small>
              </span>
            </a>
            <a href="/track">
              <Files size={18} />
              Track application
            </a>
          </div>
        </div>
        <div className="cd-nav">
          <nav className="cd-width" aria-label="Main">
            {navigation.map(([name, url]) => (
              <a key={name} href={url} aria-current={current === url ? 'page' : undefined}>
                {name}
              </a>
            ))}
            <button onClick={() => show()}>
              <Bookmark size={16} />
              Saved
            </button>
          </nav>
        </div>
        <div className="cd-width cd-tools">
          <form
            role="search"
            action="/jobs"
            onSubmit={(e) => {
              e.preventDefault();
              show(String(new FormData(e.currentTarget).get('q') || ''));
            }}
          >
            <Search size={19} />
            <input
              aria-label="Search notices and services"
              name="q"
              required
              maxLength={120}
              placeholder="Search notices and services"
            />
            <button>Search</button>
          </form>
          <b>Quick links</b>
          {[
            'JKSSB',
            'SSC',
            'IGNOU',
            'Syllabus',
            'Date Sheet',
            'Scholarship',
          ].map((q) => (
            <button key={q} onClick={() => show(q)}>
              {q}
            </button>
          ))}
          {onAlerts && (
            <button
              onClick={onAlerts}
              aria-label={'Notifications, ' + unread + ' unread'}
            >
              <Bell size={18} />
              {unread || ''}
            </button>
          )}
        </div>
        <dialog
          ref={modal}
          aria-label={title}
          className="cd-modal"
          onClose={() => request.current++}
        >
          <div>
            <strong>{title}</strong>
            <button aria-label="Close" onClick={() => modal.current?.close()}>
              <X />
            </button>
          </div>
          <p role="status">{status}</p>
          {list.map((r) => (
            <a key={r.href} href={r.href}>
              {r.label}
              <ArrowRight size={16} />
            </a>
          ))}
        </dialog>
      </header>
    </>
  );
}

const tiles = [
  '#22549c',
  '#027365',
  '#64429c',
  '#ad4616',
  '#a62750',
  '#086387',
  '#3f509b',
  '#346c42',
];
export function ClassicBoard({
  posts,
  whatsapp,
  telegram,
}: {
  posts: SarkariItem[];
  whatsapp?: string;
  telegram?: string;
}) {
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    setSaved(readSaved());
    const sync = () => setSaved(readSaved());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function toggle(id: string) {
    const next = saved.includes(id)
      ? saved.filter((x) => x !== id)
      : [id, ...saved];
    setSaved(next);
    try {
      localStorage.setItem(savedKey, JSON.stringify(next));
    } catch {}
  }
  const feed = useMemo(() => buildHomepageFeedData(posts), [posts]);
  const { buckets, verifiedPosts } = feed;
  const extras = useMemo(
    () =>
      verifiedPosts
        .map((p) => ({ p, c: classifySarkariNotice(p) }))
        .filter((x) => !x.c.isProcurementOrVendor),
    [verifiedPosts],
  );
  const syllabus = extras
    .filter(
      (x) => x.c.canonicalType === 'syllabus' || x.p.category === 'syllabus',
    )
    .map((x) => x.p);
  const dates = extras
    .filter(
      (x) =>
        x.c.canonicalType === 'exam_schedule' ||
        x.p.noticeType === 'date_sheet',
    )
    .map((x) => x.p);
  const jobs = buckets.jobs.filter(
    (p) =>
      p.category !== 'govt_schemes' &&
      p.noticeType !== 'scheme' &&
      p.stage !== 'scheme',
  );
  const panels = [
    {
      name: 'Results',
      Icon: FileText,
      items: buckets.results,
      href: '/jobs?tab=results',
    },
    {
      name: 'Admit Cards',
      Icon: IdCard,
      items: buckets.admit_card,
      href: '/jobs?tab=admit_cards',
    },
    {
      name: 'Latest Jobs',
      Icon: BriefcaseBusiness,
      items: jobs,
      href: '/jobs',
    },
    {
      name: 'Answer Keys',
      Icon: CircleCheck,
      items: buckets.answer_key,
      href: '/jobs?tab=answer_keys',
    },
    {
      name: 'Education & Admissions',
      Icon: GraduationCap,
      items: buckets.admission,
      href: '/education',
    },
    {
      name: 'Syllabus',
      Icon: BookOpen,
      items: syllabus,
      href: '/jobs?q=syllabus',
    },
    {
      name: 'Exam Schedules',
      Icon: Clock3,
      items: dates,
      href: '/education?q=date%20sheet',
    },
  ];
  const featured = new Map<string, SarkariItem>();
  for (const { item } of feed.closingSoonDeadlines) {
    if (extras.some((x) => x.p.id === item.id)) featured.set(item.id, item);
  }
  for (let i = 0; i < 8; i++)
    for (const { items } of panels) {
      if (items[i]) featured.set(items[i].id, items[i]);
    }
  for (const { p } of extras) featured.set(p.id, p);
  const highlights = [...featured.values()];
  const panel = (
    { name, Icon, items, href }: (typeof panels)[number],
    limit: number,
  ) => (
    <section className="cd-panel" key={name}>
      <h2>
        <Icon size={21} />
        {name}
      </h2>
      {items.slice(0, limit).map((p) => (
        <div className="cd-row" key={p.id}>
          <a href={postUrl(p)}>{p.title}</a>
          <button
            aria-pressed={saved.includes(p.id)}
            aria-label={'Bookmark ' + p.title}
            onClick={() => toggle(p.id)}
          >
            <Bookmark size={16} />
          </button>
        </div>
      ))}
      {!items.length && <p>No recent notices in this section.</p>}
      <a className="cd-all" href={href}>
        View all {name.toLowerCase()} <ArrowRight size={15} />
      </a>
    </section>
  );
  return (
    <div className="cd-classic cd-width cd-board">
      <h1>Government Jobs, Exam Results &amp; Admissions</h1>
      <div className="cd-high">
        {highlights.slice(8, 11).map((p) => (
          <a key={p.id} href={postUrl(p)}>
            {p.title}
          </a>
        ))}
      </div>
      <div className="cd-label">
        <b>Featured notices</b>
        <a href="/deadlines">
          Closing soon <ArrowRight size={15} />
        </a>
      </div>
      <div className="cd-tiles">
        {highlights.slice(0, 8).map((p, i) => (
          <a
            key={p.id}
            style={{ backgroundColor: tiles[i] }}
            href={postUrl(p)}
            title={p.title}
          >
            <small>{p.org || p.institution || 'Notice'}</small>
            <strong>{p.title}</strong>
            <ArrowUpRight size={16} />
          </a>
        ))}
      </div>
      <div className="cd-columns">
        {panels.slice(0, 5).map((p, i) => panel(p, i < 3 ? 8 : 6))}
        <div className="cd-stack">
          {panels.slice(5).map((p) => panel(p, 3))}
        </div>
      </div>
      <section className="cd-service">
        <h2>CSC services &amp; resources</h2>
        <div>
          {[
            ['All services', '/services'],
            ['PAN card', '/service/csc-pan'],
            ['Certificates', '/service/csc-certificates'],
            ['Passport', '/service/csc-passport'],
            ['Schemes', '/schemes'],
            ['Tools', '/tools'],
            ['Calculators', '/calculators'],
            ['Archive', '/archive'],
          ].map(([label, url]) => (
            <a key={url} href={url}>
              {label}
            </a>
          ))}
        </div>
        <p>
          Independent assistance centre. Confirm details with the issuing
          authority.{' '}
          {whatsapp &&
            /^https:\/\/(?:chat\.|www\.)?whatsapp\.com\//i.test(whatsapp) && (
              <a href={whatsapp}>WhatsApp alerts</a>
            )}{' '}
          {telegram && /^https:\/\/t\.me\//i.test(telegram) && (
            <a href={telegram}>Telegram</a>
          )}
        </p>
      </section>
    </div>
  );
}
