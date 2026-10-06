// Validates content/**/*.md before every build: `node scripts/check-content.ts`.
import { existsSync, globSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { parseContent, type RawFiles } from '../src/content/parse.ts'

const root = join(import.meta.dirname, '..')
const contentDir = join(root, 'content')

const files: RawFiles = Object.fromEntries(
  globSync('**/*.md', { cwd: contentDir }).map((p) => [
    p.replaceAll('\\', '/'),
    readFileSync(join(contentDir, p), 'utf8'),
  ]),
)

try {
  const content = parseContent(files)
  const missingCovers = content.projects
    .filter((p) => p.cover && !existsSync(join(root, 'public', p.cover)))
    .map((p) => `projects/${p.slug}: cover ${p.cover} not found in public/`)
  if (missingCovers.length) throw new Error(missingCovers.join('\n'))

  console.log(
    `content ok: ${content.projects.length} projects, ${content.experience.length} experience, ` +
      `${content.certifications.length} certifications (${relative(root, contentDir)}/)`,
  )
} catch (e) {
  console.error((e as Error).message)
  process.exit(1)
}
