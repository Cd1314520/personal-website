// Validates content/**/*.md without a full build: `npm run check:content`.
import { join } from 'node:path'
import { loadContent } from './content-plugin.ts'

try {
  const { content } = loadContent(join(import.meta.dirname, '..'))
  const count = (kind: string) => content.entries.filter((e) => e.kind === kind).length
  console.log(
    `content ok: ${count('project')} projects, ${count('experience')} experience, ` +
      `${content.certifications.length} certifications`,
  )
} catch (e) {
  console.error((e as Error).message)
  process.exit(1)
}
