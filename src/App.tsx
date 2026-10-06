import { ARCHIVE, BUILDINGS } from './config/buildings.ts'
import { content } from './content/index.ts'

// Phase 0 placeholder: proves content loads and validates. Replaced by ChrisOS in Phase 1.
export default function App() {
  const entries = [...content.projects, ...content.experience]
  return (
    <main style={{ padding: 32, fontFamily: 'system-ui, sans-serif', lineHeight: 1.5 }}>
      <h1>◆ ChrisOS (scaffold)</h1>
      <p>
        {content.projects.length} projects · {content.experience.length} experience entries ·{' '}
        {content.certifications.length} certifications
      </p>
      {[...BUILDINGS, ARCHIVE].map((b) => (
        <section key={b.id}>
          <h2>{b.label}</h2>
          <ul>
            {entries
              .filter((e) => e.buildings.includes(b.id))
              .map((e) => (
                <li key={e.slug}>
                  {e.title} <small>({e.status})</small>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
