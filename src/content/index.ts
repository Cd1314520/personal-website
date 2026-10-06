import { parseContent, type RawFiles } from './parse.ts'

const modules = import.meta.glob<string>('/content/**/*.md', { query: '?raw', import: 'default', eager: true })

const files: RawFiles = Object.fromEntries(
  Object.entries(modules).map(([path, raw]) => [path.replace(/^\/content\//, ''), raw]),
)

// Throws at startup on invalid content; `npm run build` catches the same errors first.
export const content = parseContent(files)
