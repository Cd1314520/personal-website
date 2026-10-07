// Pure parsing/validation. Runs in Node only (Vite content plugin, check-content script).
import { parse as parseYaml } from 'yaml'
import type { z } from 'zod'
import {
  certificationsSchema,
  experienceSchema,
  nowSchema,
  profileSchema,
  projectSchema,
  type Certification,
  type Experience,
  type Now,
  type Profile,
  type Project,
} from './schema.ts'

export type RawFiles = Record<string, string> // path relative to content/ → file text

export type Content = {
  projects: Project[]
  experience: Experience[]
  certifications: Certification[]
  now: Now
  profile: Profile
}

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/

function splitFrontmatter(path: string, raw: string) {
  const m = FRONTMATTER.exec(raw)
  if (!m) throw new Error(`${path}: missing --- frontmatter ---`)
  return { data: parseYaml(m[1]) ?? {}, body: m[2].trim() }
}

function parseFile<S extends z.ZodType>(schema: S, path: string, raw: string): z.infer<S> & { body: string } {
  const { data, body } = splitFrontmatter(path, raw)
  const result = schema.safeParse(data)
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
    throw new Error(`${path}: invalid frontmatter\n${issues.join('\n')}`)
  }
  return { ...(result.data as object), body } as z.infer<S> & { body: string }
}

const byDateDesc = (a: { date?: string; start?: string }, b: { date?: string; start?: string }) =>
  (b.date ?? b.start ?? '').localeCompare(a.date ?? a.start ?? '')

/** Parses and validates every content file. Collects all errors and throws once. */
export function parseContent(files: RawFiles): Content {
  const errors: string[] = []
  const attempt = <T>(fn: () => T): T | undefined => {
    try {
      return fn()
    } catch (e) {
      errors.push((e as Error).message)
    }
  }
  const pick = (prefix: string) => Object.entries(files).filter(([p]) => p.startsWith(prefix))
  const single = (path: string) => {
    if (!(path in files)) errors.push(`${path}: file is missing`)
    return files[path]
  }

  // Slugs share one namespace: both kinds open as /projects/<slug> windows.
  const slugOwner = new Map<string, string>()
  const claimSlug = <T extends { slug: string }>(path: string, entry: T | undefined) => {
    if (!entry) return undefined
    const owner = slugOwner.get(entry.slug)
    if (owner) errors.push(`${path}: slug "${entry.slug}" is already used by ${owner}`)
    slugOwner.set(entry.slug, path)
    return entry
  }

  const projects = pick('projects/')
    .map(([p, raw]) =>
      claimSlug(
        p,
        attempt(() => parseFile(projectSchema, p, raw)),
      ),
    )
    .filter((x) => x !== undefined)
  const experience = pick('experience/')
    .map(([p, raw]) =>
      claimSlug(
        p,
        attempt(() => parseFile(experienceSchema, p, raw)),
      ),
    )
    .filter((x) => x !== undefined)

  const certsRaw = single('certifications.md')
  const certs =
    certsRaw === undefined ? undefined : attempt(() => parseFile(certificationsSchema, 'certifications.md', certsRaw))
  const nowRaw = single('now.md')
  const now = nowRaw === undefined ? undefined : attempt(() => parseFile(nowSchema, 'now.md', nowRaw))
  const profileRaw = single('profile.md')
  const profile =
    profileRaw === undefined ? undefined : attempt(() => parseFile(profileSchema, 'profile.md', profileRaw))

  if (errors.length || !certs || !now || !profile) {
    throw new Error(`Content validation failed (${errors.length} error(s)):\n\n${errors.join('\n\n')}`)
  }

  return {
    projects: projects.sort(byDateDesc),
    experience: experience.sort(byDateDesc),
    certifications: certs.items,
    now,
    profile,
  }
}
