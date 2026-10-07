import { content, entryDates, formatRange } from '../../content/index.ts'
import { OSLink } from '../OSLink.tsx'

export function ResumeApp() {
  const { profile, entries, certifications } = content
  const projects = entries.filter((e) => e.kind === 'project' && e.status !== 'archived')
  const experience = entries.filter((e) => e.kind === 'experience')

  return (
    <div className="resume">
      <div className="resume-sheet">
        <header className="resume-header">
          <h3>
            {profile.preferredName} ({profile.name.split(' ')[0]}) Dong
          </h3>
          <p>
            {profile.location} · <a href={`mailto:${profile.email}`}>{profile.email}</a> ·{' '}
            <a href={profile.links.github}>GitHub</a> · <a href={profile.links.linkedin}>LinkedIn</a>
          </p>
        </header>

        <section>
          <h4>Education</h4>
          <ul className="resume-list">
            {profile.education.map((ed) => (
              <li key={ed.degree}>
                <strong>{ed.degree}</strong>, {ed.school}
                <span className="resume-date">
                  {ed.expected ? 'Expected ' : ''}
                  {formatRange(ed.end)}
                  {ed.gpa ? ` · GPA ${ed.gpa}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h4>Experience</h4>
          <ul className="resume-list">
            {experience.map((e) => (
              <li key={e.slug}>
                <OSLink to={`entry:${e.slug}`}>
                  <strong>{e.title}</strong>
                </OSLink>
                , {e.kind === 'experience' && e.org}
                <span className="resume-date">{entryDates(e)}</span>
                <span className="resume-sub">{e.summary}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h4>Projects</h4>
          <ul className="resume-list">
            {projects.map((p) => (
              <li key={p.slug}>
                <OSLink to={`entry:${p.slug}`}>
                  <strong>{p.title}</strong>
                </OSLink>
                <span className="resume-date">{entryDates(p)}</span>
                <span className="resume-sub">{p.summary}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h4>Skills</h4>
          <dl className="resume-skills">
            {Object.entries(profile.skills).map(([group, items]) => (
              <div key={group}>
                <dt>{group}</dt>
                <dd>{items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h4>Certifications</h4>
          <ul className="resume-list">
            {certifications.map((c) => (
              <li key={c.name}>
                {c.name}, {c.issuer}
                <span className="resume-date">{formatRange(c.date)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
