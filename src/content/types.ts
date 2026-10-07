// Client-side content shapes: frontmatter plus Markdown bodies pre-rendered to HTML at build time.
import type { Certification, Experience, Now, Profile, Project } from './schema.ts'

type Rendered<T> = Omit<T, 'body'> & { html: string }

export type ProjectEntry = Rendered<Project> & { kind: 'project' }
export type ExperienceEntry = Rendered<Experience> & { kind: 'experience' }
export type Entry = ProjectEntry | ExperienceEntry

export type SiteContent = {
  entries: Entry[]
  certifications: Certification[]
  now: Rendered<Now> & { lines: string[] }
  profile: Rendered<Profile>
}
