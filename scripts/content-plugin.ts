// Vite plugin: parses content/**/*.md at build time and serves it as `virtual:content`,
// so the browser gets plain JSON with pre-rendered HTML (no YAML/zod/markdown in the bundle).
import { existsSync, globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { marked } from 'marked'
import { normalizePath, type Plugin } from 'vite'
import { LANDMARKS } from '../src/config/landmarks.ts'
import { parseContent, type RawFiles } from '../src/content/parse.ts'
import type { Entry, SiteContent } from '../src/content/types.ts'

const ID = 'virtual:content'
const RESOLVED_ID = '\0' + ID

const md = (src: string) => marked.parse(src, { async: false })

export function loadContent(root: string): { content: SiteContent; files: string[] } {
  const contentDir = join(root, 'content')
  const paths = globSync('**/*.md', { cwd: contentDir }).map((p) => normalizePath(p))
  const files: RawFiles = Object.fromEntries(paths.map((p) => [p, readFileSync(join(contentDir, p), 'utf8')]))
  const parsed = parseContent(files)

  const missingCovers = [...parsed.projects, ...parsed.experience]
    .filter((p) => p.cover && !existsSync(join(root, 'public', p.cover)))
    .map((p) => `${p.slug}: cover ${p.cover} not found in public/`)
  if (missingCovers.length) throw new Error(missingCovers.join('\n'))

  const slugs = new Set([...parsed.projects, ...parsed.experience].map((e) => e.slug))
  const badLandmarks = LANDMARKS.filter((l) => !slugs.has(l.entry)).map(
    (l) => `config/landmarks.ts: ${l.id} opens '${l.entry}', which is not a content entry`,
  )
  if (badLandmarks.length) throw new Error(badLandmarks.join('\n'))

  const entries: Entry[] = [
    ...parsed.projects.map(({ body, ...p }) => ({ ...p, kind: 'project' as const, html: md(body) })),
    ...parsed.experience.map(({ body, ...e }) => ({ ...e, kind: 'experience' as const, html: md(body) })),
  ]
  const { body: nowBody, ...now } = parsed.now
  const { body: profileBody, ...profile } = parsed.profile

  return {
    files: paths.map((p) => join(contentDir, p)),
    content: {
      entries,
      certifications: parsed.certifications,
      now: {
        ...now,
        html: md(nowBody),
        lines: nowBody
          .split('\n')
          .map((l) => l.replace(/^[-*]\s+/, '').trim())
          .filter(Boolean),
      },
      profile: { ...profile, html: md(profileBody) },
    },
  }
}

export default function contentPlugin(): Plugin {
  let root = process.cwd()
  return {
    name: 'chris-content',
    configResolved(config) {
      root = config.root
    },
    resolveId(id) {
      if (id === ID) return RESOLVED_ID
    },
    load(id) {
      if (id !== RESOLVED_ID) return
      const { content, files } = loadContent(root)
      files.forEach((f) => this.addWatchFile(f))
      return `export default ${JSON.stringify(content)}`
    },
    configureServer(server) {
      const contentDir = normalizePath(join(root, 'content'))
      server.watcher.add(contentDir)
      const reload = (file: string) => {
        if (!normalizePath(file).startsWith(contentDir)) return
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', reload)
      server.watcher.on('change', reload)
      server.watcher.on('unlink', reload)
    },
  }
}
