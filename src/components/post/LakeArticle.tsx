import {ApplyButton, FollowBox, Comments} from '../ArticleCommunity';
import React, { useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardList,
  ExternalLink,
  FileText,
  Landmark,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import './LakeArticle.css';

export interface LakeAction {
  text: string;
  href: string;
  subtext?: string;
  download?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export interface LakeProps {
  id: string;
  category: string;
  title: string;
  accent?: string;
  subtitle: string;
  trail: ReactNode;
  assisted?: string;
  author?: string;
  published: string;
  updated?: string;
  controls?: ReactNode;
  warning?: ReactNode;
  actions: LakeAction[];
  source?: LakeAction;
  verifiedDate?: string;
  factsTitle: string;
  facts: [string, string][];
  stepsTitle: string;
  steps: [string, string][];
  body: ReactNode;
  ad?: ReactNode;
  extra?: ReactNode;
  faq: [string, string][];
  related: LakeAction[];
  stages?: [string, string, 'done' | 'current' | 'other'][];
  checks?: string[];
  checklistTitle?: string;
  onNavigate?: (href: string) => void;
  demo?: boolean;
}

function Checklist({ items, title }: { items: string[]; title?: string }) {
  const [done, set] = useState<number[]>([]);
  return (
    <section className="la-night" aria-label="Before you leave checklist">
      <h2>{title || 'Document checklist'}</h2>
      {items.map((item, idx) => (
        <label key={idx}>
          <input
            type="checkbox"
            checked={done.includes(idx)}
            onChange={() =>
              set(done.includes(idx) ? done.filter((j) => idx !== j) : [...done, idx])
            }
          />
          <span>{item}</span>
        </label>
      ))}
    </section>
  );
}

function isAllowedActionHref(href: string, demo?: boolean): boolean {
  if (/^https:\/\//i.test(href)) return true;
  if (href.startsWith('/downloads/')) return true;
  if (demo && href === '#sample') return true;
  return false;
}

export function LakeArticle(p: LakeProps) {
  const articleRef = React.useRef<HTMLElement>(null);
  const jumpTo = (selector: string) => {
    const target = articleRef.current?.querySelector<HTMLElement>(selector);
    if (!target) return;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({block: 'start'});
  };
  const icons = [CalendarDays, Landmark, ClipboardList, MapPin];
  const actions = p.actions.filter((a) => isAllowedActionHref(a.href, p.demo));

  const handleInternalLink = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (
      href.startsWith('/') &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.shiftKey &&
      !e.altKey &&
      e.button === 0 &&
      p.onNavigate
    ) {
      e.preventDefault();
      p.onNavigate(href);
    }
  };

  return (
    <div className="la-page">
      <article ref={articleRef} className="la" aria-labelledby="post-page-h1">
        <nav aria-label="Breadcrumb">
          {p.trail}
          {p.demo && <b>Design demo</b>}
        </nav>

        <header className="la-hero">
          <div>
            <b>{p.category}</b>
            {p.demo && ' · Sample notice'}
          </div>
          <h1 id="post-page-h1">
            {p.title}
            {p.accent && <span> {p.accent}</span>}
          </h1>
          <p>{p.subtitle}</p>
        </header>

        <div className="la-credit">
          {p.author && <img width="48" height="48" style={{borderRadius:"50%"}} src="/er-wasu.webp" alt=""/>}
          <div>
            {p.author && <strong>{p.author}</strong>}
            <small>
              Published {p.published}
              {p.updated ? ` · Updated ${p.updated}` : ''}
            </small>
          </div>
          {p.controls}
        </div>

        {p.warning}
        {!p.demo && (
          <div className="cd-jump la-no-print" role="group" aria-label="Jump to section">
            {!!p.facts.length && <button onClick={() => jumpTo('.la-facts')}>Key facts</button>}
            {!!p.body && <button onClick={() => jumpTo('.la-body')}>Notice details</button>}
            {!!p.steps.length && <button onClick={() => jumpTo('.la-step')}>Steps</button>}
            {!!p.checks?.length && <button onClick={() => jumpTo('.la-night')}>Documents</button>}
            {!!(actions.length || p.source) && <button onClick={() => jumpTo('[aria-label="Official links"]')}>Official links ↓</button>}
          </div>
        )}

        {!p.demo && p.assisted && <ApplyButton service={p.assisted}/>}
        {!p.demo && <FollowBox/>}
        <div className="la-grid">
          <div>
            {!!(actions.length || p.source) && (
              <section aria-label="Official links">
                <h2>Official links</h2>
                {actions.length > 0 && (
                  <div className="la-links">
                    {actions.map((a, i) => {
                      const isExternal = /^https:\/\//i.test(a.href);
                      return (
                        <a
                          href={a.href}
                          key={`${a.href}-${i}`}
                          download={a.download}
                          onClick={a.onClick}
                          target={isExternal && !a.download ? '_blank' : undefined}
                          rel={isExternal ? 'noopener noreferrer' : undefined}
                        >
                          {i === 1 ? (
                            <FileText size={16} aria-hidden="true" />
                          ) : (
                            <ExternalLink size={16} aria-hidden="true" />
                          )}
                          <span>{a.text}</span>
                        </a>
                      );
                    })}
                  </div>
                )}
                {p.source && isAllowedActionHref(p.source.href, p.demo) && (
                  <a
                    className="la-source"
                    href={p.source.href}
                    target={/^https:\/\//i.test(p.source.href) ? '_blank' : undefined}
                    rel={/^https:\/\//i.test(p.source.href) ? 'noopener noreferrer' : undefined}
                  >
                    Source · {p.source.text} ↗
                  </a>
                )}
              </section>
            )}

            {!!p.facts.length && (
              <section aria-label={p.factsTitle}>
                <h2>{p.factsTitle}</h2>
                <div className="la-facts">
                  {p.facts.map(([label, text], i) => {
                    const Icon = icons[i % 4];
                    return (
                      <div key={`${label}-${i}`}>
                        <small>
                          <Icon size={15} aria-hidden="true" />
                          {label}
                        </small>
                        <strong>{text}</strong>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {!!p.steps.length && (
              <section aria-label={p.stepsTitle}>
                <h2>{p.stepsTitle}</h2>
                {p.steps.map(([titleText, descText], i) => (
                  <div className="la-step" key={`${titleText}-${i}`}>
                    <i aria-hidden="true">{i + 1}</i>
                    <div>
                      <strong>{titleText}</strong>
                      <p>{descText}</p>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {p.ad && (
              <div className="la-ad">
                <small>Advertisements</small>
                {p.ad}
              </div>
            )}

            {p.body && <section className="la-body">{p.body}</section>}

            {p.extra}

            {!!p.faq.length && (
              <section id="la-sec-faq" aria-label="Frequently asked questions">
                <h2>Frequently asked questions</h2>
                {p.faq.map(([q, a], i) => (
                  <details key={`${q}-${i}`} open={i === 0}>
                    <summary>
                      <span>{q}</span>
                      <ChevronDown size={16} aria-hidden="true" />
                    </summary>
                    <p>{a}</p>
                  </details>
                ))}
              </section>
            )}

            {!!p.related.length && (
              <section id="la-sec-related" aria-label="Related guides">
                <h2>Related guides</h2>
                {p.related.map((a) => (
                  <a
                    className="la-related"
                    href={a.href}
                    key={a.href + a.text}
                    onClick={(e) => handleInternalLink(e, a.href)}
                  >
                    <span>
                      <span>{a.text}</span>
                      {a.subtext && <small>{a.subtext}</small>}
                    </span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                ))}
              </section>
            )}
          </div>

          <aside aria-label="Status tracker and verification details">
            {!!p.stages?.length && (
              <section aria-label="Recruitment tracker">
                <h2>Recruitment tracker</h2>
                {p.stages.map(([name, status, type], i) => (
                  <div className={`la-stage ${type}`} key={`${name}-${i}`}>
                    <i aria-hidden="true">
                      {type === 'done' ? <Check size={13} /> : i + 1}
                    </i>
                    <span>{name}</span>
                    <small>{status}</small>
                  </div>
                ))}
              </section>
            )}

            {!!p.checks?.length && <Checklist key={p.id} items={p.checks} title={p.checklistTitle} />}

            <section className="la-about" id="la-about-guide">
              <h2>
                <ShieldCheck size={19} aria-hidden="true" />
                About this guide
              </h2>
              <p>
                CSC Dost is an independent publisher. Always confirm dates and
                instructions with the issuing authority.
              </p>
              {p.demo ? (
                <p>
                  Sample only. Links in this preview stay on this page. No live
                  downloads or ads.
                </p>
              ) : p.verifiedDate && p.source ? (
                <p>Source checked {p.verifiedDate}</p>
              ) : null}
            </section>
          </aside>
        </div>
        {!p.demo && <Comments key={p.id} topic={'post:'+p.id}/>}
      </article>
    </div>
  );
}

export default LakeArticle;
