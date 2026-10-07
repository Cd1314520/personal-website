import { content, formatRange } from '../../content/index.ts'
import { OSLink } from '../OSLink.tsx'

export function AboutApp() {
  const { profile, now, certifications } = content
  return (
    <div className="about">
      <div className="about-head">
        {profile.photo && (
          <img
            className="about-photo"
            src={profile.photo}
            alt={`Portrait of ${profile.preferredName}`}
            width={140}
            height={175}
          />
        )}
        <div className="prose about-intro" dangerouslySetInnerHTML={{ __html: profile.html }} />
      </div>
      <section>
        <h3>Right now</h3>
        <div className="prose" dangerouslySetInnerHTML={{ __html: now.html }} />
      </section>
      <section>
        <h3>Education</h3>
        <ul className="plain-list">
          {profile.education.map((ed) => (
            <li key={ed.degree}>
              <strong>{ed.degree}</strong>, {ed.school} ({ed.expected ? 'expected ' : ''}
              {formatRange(ed.end)}
              {ed.gpa ? `, GPA ${ed.gpa}` : ''})
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Certifications</h3>
        <ul className="plain-list">
          {certifications.map((c) => (
            <li key={c.name}>
              {c.name} · {c.issuer}, {formatRange(c.date)}
            </li>
          ))}
        </ul>
      </section>
      {profile.community.length > 0 && (
        <section>
          <h3>Around Houston</h3>
          <p>I show up at {profile.community.join(', ')} meetups.</p>
        </section>
      )}
      <p className="about-actions">
        <OSLink to="resume" className="btn btn-ink">
          Open résumé
        </OSLink>
        <OSLink to="contact" className="btn">
          Contact me
        </OSLink>
      </p>
    </div>
  )
}
