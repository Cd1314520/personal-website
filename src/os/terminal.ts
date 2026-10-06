// Mini shell for the Terminal window. Pure: input in, output lines and an optional effect out.
import type { FolderId } from '../config/buildings.ts'
import { RESUME_VERSIONS } from '../config/resume.ts'
import { content, entriesIn, entryBySlug, folderById, FOLDERS } from '../content/index.ts'
import type { WinId } from '../routes.ts'
import type { ResumeVersion } from '../store.ts'

export type Tone = 'prompt' | 'hl' | 'muted' | 'err'
export type Segment = { text: string; tone?: Tone }
export type Line = Segment[]
export type Effect = { open: WinId } | { resume: ResumeVersion } | { clear: true }
export type Result = { lines: Line[]; effect?: Effect }

const say = (text: string, tone?: Tone): Line => [{ text, tone }]
const OPENABLE = ['about', 'resume', 'contact', 'terminal'] as const

const COMMANDS: [string, string][] = [
  ['help', 'show this list'],
  ['whoami', 'who built this'],
  ['ls [folder]', 'list folders, or what is inside one'],
  ['cat now.txt', 'what I am working on right now'],
  ['cat <project>', 'one-line summary of a project'],
  ['open <name>', 'open a folder, project, about, resume or contact'],
  ['resume [robotics|ai|ee]', 'open my résumé'],
  ['contact', 'get in touch'],
  ['clear', 'clear the screen'],
  ['exit', 'back to the island'],
]

export const COMMAND_NAMES = ['help', 'whoami', 'ls', 'cat', 'open', 'resume', 'contact', 'clear', 'exit']

/** Completion candidates for the word being typed. */
export function completions(input: string): string[] {
  const [cmd, ...rest] = input.trimStart().split(/\s+/)
  if (rest.length === 0) return COMMAND_NAMES.filter((c) => c.startsWith(cmd))
  const arg = rest.join(' ')
  const slugs = content.entries.map((e) => e.slug)
  const folders = FOLDERS.map((f) => `${f.id}/`)
  const pool =
    cmd === 'open'
      ? [...folders.map((f) => f.slice(0, -1)), ...slugs, ...OPENABLE]
      : cmd === 'ls'
        ? folders
        : cmd === 'cat'
          ? ['now.txt', ...slugs]
          : cmd === 'resume'
            ? RESUME_VERSIONS.map((v) => v.id)
            : []
  return pool.filter((p) => p.startsWith(arg)).map((p) => `${cmd} ${p}`)
}

function ls(arg?: string): Line[] {
  if (!arg || arg === '~' || arg === '.') {
    return [[...FOLDERS.map((f) => ({ text: `${f.id}/  `, tone: 'hl' as const })), { text: 'now.txt  resume.pdf' }]]
  }
  const id = arg.replace(/\/$/, '')
  if (id === 'projects' || id === 'experience') {
    const kind = id === 'projects' ? 'project' : 'experience'
    return content.entries.filter((e) => e.kind === kind).map((e) => say(e.slug, 'hl'))
  }
  if (!folderById.has(id)) return [say(`ls: ${arg}: no such folder. Try 'ls'.`, 'err')]
  return entriesIn(id as FolderId).map((e) => [
    { text: e.slug.padEnd(28), tone: 'hl' },
    { text: e.status, tone: 'muted' },
  ])
}

function resolveOpen(arg: string): WinId | undefined {
  const id = arg.replace(/\/$/, '').replace(/\.md$/, '')
  if (folderById.has(id)) return `folder:${id as FolderId}`
  if (entryBySlug.has(id)) return `entry:${id}`
  if ((OPENABLE as readonly string[]).includes(id)) return id as WinId
  if (id === 'resume.pdf') return 'resume'
  return undefined
}

export function run(input: string): Result {
  const [cmd = '', ...args] = input.trim().split(/\s+/)
  const arg = args.join(' ')
  const { profile, now } = content

  switch (cmd) {
    case '':
      return { lines: [] }
    case 'help':
      return {
        lines: [
          say('Commands:'),
          ...COMMANDS.map(([c, d]): Line => [
            { text: `  ${c.padEnd(26)}`, tone: 'hl' },
            { text: d, tone: 'muted' },
          ]),
          say('Tab completes, ↑ ↓ walk through history.', 'muted'),
        ],
      }
    case 'whoami':
      return { lines: [say(`${profile.name} (${profile.preferredName}), ${profile.headline}`)] }
    case 'ls':
      return { lines: ls(arg || undefined) }
    case 'cat': {
      if (arg === 'now.txt') return { lines: now.lines.map((l) => say(`• ${l}`)) }
      const e = entryBySlug.get(arg.replace(/\.md$/, ''))
      if (e) return { lines: [say(e.title, 'hl'), say(e.summary), say(`open ${e.slug}  → full write-up`, 'muted')] }
      return { lines: [say(`cat: ${arg || '(nothing)'}: no such file. Try 'cat now.txt'.`, 'err')] }
    }
    case 'open': {
      const target = resolveOpen(arg)
      if (!target) return { lines: [say(`open: ${arg || '(nothing)'}: not found. Try 'ls'.`, 'err')] }
      return { lines: [say(`opening ${arg}…`, 'muted')], effect: { open: target } }
    }
    case 'resume': {
      const v = RESUME_VERSIONS.find((r) => r.id === (arg || 'robotics'))
      if (!v) return { lines: [say(`resume: pick one of ${RESUME_VERSIONS.map((r) => r.id).join(', ')}`, 'err')] }
      return { lines: [say(`opening ${v.label} résumé…`, 'muted')], effect: { resume: v.id } }
    }
    case 'contact':
    case 'email':
      return { lines: [say(profile.email, 'hl')], effect: { open: 'contact' } }
    case 'clear':
      return { lines: [], effect: { clear: true } }
    case 'exit':
      return { lines: [say('The island is still under construction. ChrisOS is home for now.', 'muted')] }
    case 'sudo':
      return { lines: [say('Permission denied. Nice try.', 'err')] }
    default:
      return { lines: [say(`command not found: ${cmd}. Type 'help'.`, 'err')] }
  }
}
