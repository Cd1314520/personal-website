// Mini shell for the Terminal window. Pure: input in, output lines and an optional effect out.
import type { FolderId } from '../config/buildings.ts'
import { content, entriesIn, entryBySlug, folderById, FOLDERS } from '../content/index.ts'
import { autoSky, SEASONS, TIMES } from '../config/sky.ts'
import type { WinId } from '../routes.ts'
import { useSky } from '../world/skyStore.ts'

export type Tone = 'prompt' | 'hl' | 'muted' | 'err'
export type Segment = { text: string; tone?: Tone }
export type Line = Segment[]
export type Effect = { open: WinId } | { clear: true } | { island: true } | { honk: true }
export type Result = { lines: Line[]; effect?: Effect }

const say = (text: string, tone?: Tone): Line => [{ text, tone }]
const OPENABLE = ['about', 'resume', 'contact', 'terminal'] as const

/** Hidden commands, listed only by 'cat .secrets'. */
const SECRETS: [string, string][] = [
  ['hello', 'say hi'],
  ['honk', 'honk the car outside'],
  ['weather', 'season and time on the island'],
  ['coffee', 'refuel'],
  ['rm -rf /', "please don't"],
  ['sudo', 'you wish'],
]

const COFFEE = ['   ( (', '    ) )', '  ........', '  |      |]', '  \\      /', "   `----'"]

const COMMANDS: [string, string][] = [
  ['help', 'show this list'],
  ['whoami', 'who built this'],
  ['ls [folder]', 'list folders, or what is inside one'],
  ['cat now.txt', 'what I am working on right now'],
  ['cat <project>', 'one-line summary of a project'],
  ['open <name>', 'open a folder, project, about, resume or contact'],
  ['resume', 'open my résumé'],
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
          : []
  return pool.filter((p) => p.startsWith(arg)).map((p) => `${cmd} ${p}`)
}

function ls(arg?: string): Line[] {
  if (arg === '-a' || arg === '-la' || arg === '-al') return [[{ text: '.secrets  ', tone: 'muted' }, ...ls()[0]]]
  if (!arg || arg === '~' || arg === '.') {
    return [[...FOLDERS.map((f) => ({ text: `${f.id}/  `, tone: 'hl' as const })), { text: 'now.txt' }]]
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
          say('Psst: some files here are hidden.', 'muted'),
        ],
      }
    case 'whoami':
      return { lines: [say(`${profile.name} (${profile.preferredName}), ${profile.headline}`)] }
    case 'ls':
      return { lines: ls(arg || undefined) }
    case 'cat': {
      if (arg === 'now.txt') return { lines: now.lines.map((l) => say(`• ${l}`)) }
      if (arg === '.secrets')
        return {
          lines: SECRETS.map(([c, d]): Line => [
            { text: `  ${c.padEnd(12)}`, tone: 'hl' },
            { text: d, tone: 'muted' },
          ]),
        }
      const e = entryBySlug.get(arg.replace(/\.md$/, ''))
      if (e) return { lines: [say(e.title, 'hl'), say(e.summary), say(`open ${e.slug}  → full write-up`, 'muted')] }
      return { lines: [say(`cat: ${arg || '(nothing)'}: no such file. Try 'cat now.txt'.`, 'err')] }
    }
    case 'open': {
      const target = resolveOpen(arg)
      if (!target) return { lines: [say(`open: ${arg || '(nothing)'}: not found. Try 'ls'.`, 'err')] }
      return { lines: [say(`opening ${arg}…`, 'muted')], effect: { open: target } }
    }
    case 'resume':
      return { lines: [say('opening résumé…', 'muted')], effect: { open: 'resume' } }
    case 'contact':
    case 'email':
      return { lines: [say(profile.email, 'hl')], effect: { open: 'contact' } }
    case 'clear':
      return { lines: [], effect: { clear: true } }
    case 'exit':
      return { lines: [say('heading back outside…', 'muted')], effect: { island: true } }
    case 'sudo':
      return { lines: [say('Permission denied. Nice try.', 'err')] }
    case 'hello':
    case 'hi':
      return { lines: [say(`Hi! I'm ${profile.preferredName}. Type 'help' to look around.`)] }
    case 'honk':
      return {
        lines: [say('Beep beep!', 'hl'), say('(the car outside heard that, if sound is on)', 'muted')],
        effect: { honk: true },
      }
    case 'weather': {
      const { sky, pick } = useSky.getState()
      const now = sky ?? autoSky(new Date())
      const mode = pick.season === 'auto' && pick.time === 'auto' ? 'following your clock' : 'picked by you'
      return {
        lines: [say(`${SEASONS[now.season].label}, ${TIMES[now.time].label.toLowerCase()} on the island (${mode}).`)],
      }
    }
    case 'coffee':
      return { lines: [...COFFEE.map((l) => say(l, 'hl')), say('Brewing… done. Back to work.')] }
    case 'rm':
      return { lines: [say('rm: permission denied. Everything here is load-bearing.', 'err')] }
    case 'vim':
    case 'nano':
    case 'emacs':
      return { lines: [say('No editors in here. The whole site is Markdown files in content/ anyway.', 'muted')] }
    default:
      return { lines: [say(`command not found: ${cmd}. Type 'help'.`, 'err')] }
  }
}
