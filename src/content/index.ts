import content from 'virtual:content'
import { ARCHIVE, BUILDINGS, type FolderId } from '../config/buildings.ts'
import type { Entry } from './types.ts'

export { content }

export const entryBySlug = new Map(content.entries.map((e) => [e.slug, e]))

export const FOLDERS = [...BUILDINGS, ARCHIVE]
export const folderById = new Map<string, (typeof FOLDERS)[number]>(FOLDERS.map((f) => [f.id, f]))

const statusRank = { active: 0, done: 1, archived: 2 }
const startOf = (e: Entry) => (e.kind === 'project' ? (e.date ?? '') : e.start)

/** Entries in a folder: active first, then newest first. */
export function entriesIn(folder: FolderId): Entry[] {
  return content.entries
    .filter((e) => e.buildings.includes(folder))
    .sort((a, b) => statusRank[a.status] - statusRank[b.status] || startOf(b).localeCompare(startOf(a)))
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const parts = (ym: string) => ({ y: ym.slice(0, 4), m: MONTHS[Number(ym.slice(5, 7)) - 1] })

/** "2026-06".."2026-08" → "Jun–Aug 2026"; open-ended → "Aug 2026–now". */
export function formatRange(start?: string, end?: string, ongoing = false): string {
  if (!start) return ''
  const s = parts(start)
  if (!end) return ongoing ? `${s.m} ${s.y}–now` : `${s.m} ${s.y}`
  const e = parts(end)
  return s.y === e.y ? `${s.m}–${e.m} ${e.y}` : `${s.m} ${s.y}–${e.m} ${e.y}`
}

export function entryDates(e: Entry): string {
  if (e.kind === 'experience') return e.dateLabel ?? formatRange(e.start, e.end, true)
  return formatRange(e.date, e.end, e.status === 'active')
}
