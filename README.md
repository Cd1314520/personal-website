# Chris Dong · portfolio

My personal site: **ChrisOS**, a little desktop where every project, lab and résumé opens as a window.
(An explorable 3D island in front of it is on the way.)

Linkedin: https://www.linkedin.com/in/chrisdong0425/ · Email: dongqizan@gmail.com

## Adding or editing content

Everything lives in `content/` as Markdown with frontmatter. No code changes needed:

- `content/projects/<slug>.md` – a project (`buildings` decides which folders it shows up in)
- `content/experience/<slug>.md` – a role, lab or club
- `content/now.md`, `content/certifications.md`, `content/profile.md`

Images go in `public/media/<slug>/`. Run `npm run check:content` to validate; the build fails on a typo.

## Development

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check, build, prerender every route to dist/
npm run preview   # serve dist/
```

Stack: Vite + React + TypeScript, zustand, content parsed at build time, every route prerendered to static HTML.
Hosted on Vercel; `api/contact.ts` sends the contact form through Resend (`RESEND_API_KEY`).
