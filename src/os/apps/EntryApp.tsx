import { entryBySlug, entryDates } from '../../content/index.ts'
import { ExternalIcon, GitHubIcon } from '../icons.tsx'
import { StatusBadge } from './StatusBadge.tsx'

const LINK_LABELS: Record<string, string> = {
  github: 'View on GitHub',
  demo: 'Open live site',
  video: 'Watch the video',
}

export function EntryApp({ slug }: { slug: string }) {
  const e = entryBySlug.get(slug)!
  const facts = [
    e.kind === 'project' && e.role ? ['My role', e.role] : null,
    e.kind === 'experience' ? ['Organization', e.org] : null,
    e.kind === 'experience' && e.advisor ? ['Advisor', e.advisor] : null,
  ].filter((f): f is [string, string] => f !== null)

  return (
    <article className="entry">
      {(e.kind === 'project' || e.cover) && (
        <div className="entry-cover">
          {e.cover ? (
            <img src={e.cover} alt={e.coverAlt ?? `${e.title} cover image`} loading="lazy" />
          ) : (
            <span className="entry-cover-empty">[ photos coming soon ]</span>
          )}
        </div>
      )}
      {e.coverCaption && <p className="entry-cover-caption">{e.coverCaption}</p>}
      <div className="entry-main">
        <div className="entry-head">
          <h3 className="entry-title">{e.title}</h3>
          <div className="entry-badges">
            <StatusBadge status={e.status} />
            {entryDates(e) && <span className="badge">{entryDates(e)}</span>}
          </div>
        </div>
        <p className="entry-summary">{e.summary}</p>
        {facts.length > 0 && (
          <dl className="entry-facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="prose" dangerouslySetInnerHTML={{ __html: e.html }} />
        {e.tags.length > 0 && (
          <ul className="tags" aria-label="Technologies">
            {e.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
        {Object.keys(e.links).length > 0 && (
          <div className="entry-links">
            {Object.entries(e.links).map(([kind, href]) => (
              <a
                key={kind}
                href={href}
                className={kind === 'github' ? 'btn btn-ink' : 'btn'}
                target="_blank"
                rel="noreferrer"
              >
                {kind === 'github' ? <GitHubIcon /> : <ExternalIcon />}
                {LINK_LABELS[kind] ?? kind}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}
