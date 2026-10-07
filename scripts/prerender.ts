// Renders every route to dist/<route>.html (plus 404.html) with per-route meta, plus sitemap.xml and robots.txt.
// Runs after `vite build` (client) and `vite build --ssr` (server bundle in dist-server/).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { SiteContent } from '../src/content/types.ts'

// Shape of src/entry-server.tsx (typed by hand: the node tsconfig doesn't compile TSX).
type ServerEntry = {
  render: (path: string) => string
  allRoutes: () => string[]
  metaFor: (path: string) => { title: string; description: string }
  content: SiteContent
}

const root = join(import.meta.dirname, '..')
const dist = join(root, 'dist')
const serverDir = join(root, 'dist-server')
const SITE_URL = (process.env.SITE_URL ?? 'https://personal-website-one-gamma-77.vercel.app').replace(/\/$/, '')

const { render, allRoutes, metaFor, content }: ServerEntry = await import(
  pathToFileURL(join(serverDir, 'entry-server.js')).href
)
const template = readFileSync(join(dist, 'index.html'), 'utf8')

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const { profile } = content
const personJsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: `${profile.name} (${profile.preferredName})`,
  alternateName: `${profile.preferredName} Dong`,
  email: `mailto:${profile.email}`,
  url: SITE_URL,
  jobTitle: profile.headline,
  ...(profile.photo ? { image: SITE_URL + profile.photo } : {}),
  alumniOf: profile.education.map((e) => ({ '@type': 'CollegeOrUniversity', name: e.school })),
  sameAs: Object.values(profile.links),
}).replace(/</g, '\\u003c')

function head(path: string): string {
  const { title, description } = metaFor(path)
  const url = SITE_URL + (path === '/' ? '' : path)
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE_URL}/og.png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="Chris (Qizan) Dong, Electrical Engineering student at the University of Houston, next to an illustrated workshop island" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:image" content="${SITE_URL}/og.png" />`,
    `<script type="application/ld+json">${personJsonLd}</script>`,
  ].join('\n    ')
}

// /projects/robot-arm → dist/projects/robot-arm.html, served without the extension (vercel.json cleanUrls).
const write = (file: string, html: string) => {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}
const page = (path: string, headHtml = head(path)) =>
  template.replace('<!--app-head-->', () => headHtml).replace('<!--app-html-->', () => render(path))

const routes = allRoutes()
for (const path of routes) write(join(dist, path === '/' ? 'index.html' : `${path}.html`), page(path))
write(
  join(dist, '404.html'),
  page('/404', head('/404').replace(/<title>.*?<\/title>/, '<title>Not found · ChrisOS</title>')),
)

writeFileSync(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    routes.map((p) => `  <url><loc>${SITE_URL}${p === '/' ? '' : p}</loc></url>`).join('\n') +
    `\n</urlset>\n`,
)
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)

rmSync(serverDir, { recursive: true, force: true })
console.log(`prerendered ${routes.length} routes → dist/`)
