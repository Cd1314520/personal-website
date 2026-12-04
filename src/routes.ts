// URL ⇄ window mapping. Every route is prerendered to static HTML (scripts/prerender.ts).
import { type FolderId } from './config/buildings.ts'
import { content, entryBySlug, folderById, FOLDERS } from './content/index.ts'

export type WinId = `folder:${FolderId}` | `entry:${string}` | 'resume' | 'contact' | 'about' | 'terminal'

const DEFAULT_WINDOWS: WinId[] = ['terminal', 'about']

export function routeFor(id: WinId): string {
  if (id.startsWith('folder:')) return `/os/${id.slice(7)}`
  if (id.startsWith('entry:')) return `/projects/${id.slice(6)}`
  if (id === 'resume' || id === 'contact') return `/${id}`
  return '/os'
}

const normalize = (path: string) => path.replace(/\/+$/, '') || '/'

/** `/` is the 3D island; every other route is ChrisOS. */
export const isIslandPath = (path: string) => normalize(path) === '/'

/** Windows to open (back to front) for a URL. Unknown URLs fall back to the default desktop. */
export function windowsForPath(rawPath: string): WinId[] {
  const path = normalize(rawPath)
  const [, section, arg] = path.split('/')
  if (section === 'os' && arg && folderById.has(arg)) return [`folder:${arg as FolderId}`]
  if (section === 'projects' && arg) {
    const entry = entryBySlug.get(arg)
    if (entry) return [`folder:${entry.buildings[0]}`, `entry:${entry.slug}`]
  }
  if (path === '/resume') return ['resume']
  if (path === '/contact') return ['contact']
  return DEFAULT_WINDOWS
}

export function allRoutes(): string[] {
  return [
    '/',
    '/os',
    ...FOLDERS.map((f) => `/os/${f.id}`),
    ...content.entries.map((e) => `/projects/${e.slug}`),
    '/resume',
    '/contact',
  ]
}

const { name, preferredName, headline } = content.profile
const SITE = `${preferredName} (${name.split(' ')[0]}) Dong`

export function metaFor(rawPath: string): { title: string; description: string } {
  const path = normalize(rawPath)
  const [, section, arg] = path.split('/')
  const fallback = {
    title: `${SITE} · ${headline}`,
    description: `${headline}. Robotics, hardware and AI projects, research and résumé.`,
  }
  if (section === 'os' && arg && folderById.has(arg)) {
    const f = folderById.get(arg)!
    return { title: `${f.label} · ${SITE}`, description: f.tagline }
  }
  if (section === 'projects' && arg && entryBySlug.has(arg)) {
    const e = entryBySlug.get(arg)!
    // Roles repeat ("Research Assistant" twice), so experience titles name the place: "… at NAIL Lab".
    const place = e.kind === 'experience' ? ` at ${e.org.split(/[,(]/)[0].trim()}` : ''
    return { title: `${e.title}${place} · ${SITE}`, description: e.summary }
  }
  if (path === '/resume') return { title: `Résumé · ${SITE}`, description: fallback.description }
  if (path === '/contact') return { title: `Contact · ${SITE}`, description: `Get in touch with ${preferredName}.` }
  return fallback
}
