import { createStore } from 'zustand/vanilla'
import type { BuildingId } from './config/buildings.ts'
import { bindStore } from './lib/bindStore.ts'
import { isIslandPath, routeFor, windowsForPath, type WinId } from './routes.ts'

export type Win = { id: WinId; x: number; y: number; z: number }
export type Scene = 'island' | 'os'

type OSState = {
  /** The 3D island (outside) or the ChrisOS desktop (inside). */
  scene: Scene
  /** False once WebGL fails or is missing; the island is then skipped for good. */
  islandAvailable: boolean
  /** Building last entered, so leaving ChrisOS puts the car back in front of it. */
  lastBuilding: BuildingId | null
  windows: Win[]
  zTop: number
  /** How the URL sync should record the next change. */
  nav: 'push' | 'replace'
  /** Window that should receive keyboard focus on its next render. */
  focusRequest: WinId | null
  open: (id: WinId) => void
  close: (id: WinId) => void
  focus: (id: WinId) => void
  move: (id: WinId, x: number, y: number) => void
  showPath: (path: string) => void
  enterOS: (ids: WinId[], building?: BuildingId) => void
  toIsland: () => void
  disableIsland: () => void
}

// Cascade so a new window never fully hides the one behind it.
const slot = (i: number) => ({ x: 132 + (i % 7) * 56, y: 20 + (i % 7) * 44 })

// The default desktop (terminal + About) sits side by side; Window clamps x to the viewport.
const HOME_LAYOUT = [
  { x: 132, y: 20 },
  { x: 800, y: 72 },
]

function layout(ids: WinId[]): Pick<OSState, 'windows' | 'zTop'> {
  const pos = (i: number) => (ids[0] === 'terminal' ? HOME_LAYOUT[i] : slot(i))
  return { windows: ids.map((id, i) => ({ id, ...pos(i), z: i + 1 })), zTop: ids.length }
}

export function initialState(path: string): Pick<OSState, 'scene' | 'windows' | 'zTop'> {
  return { scene: isIslandPath(path) ? 'island' : 'os', ...layout(windowsForPath(path)) }
}

export const topWindow = (windows: Win[]) =>
  windows.reduce<Win | undefined>((top, w) => (!top || w.z > top.z ? w : top), undefined)

/** The URL that represents the current state. */
export function currentPath(s: Pick<OSState, 'scene' | 'windows'>): string {
  if (s.scene === 'island') return '/'
  const top = topWindow(s.windows)
  return top ? routeFor(top.id) : '/os'
}

function withOpened({ windows, zTop }: Pick<OSState, 'windows' | 'zTop'>, id: WinId) {
  const z = zTop + 1
  const existing = windows.find((w) => w.id === id)
  return {
    windows: existing
      ? windows.map((w) => (w.id === id ? { ...w, z } : w))
      : [...windows, { id, ...slot(windows.length), z }],
    zTop: z,
  }
}

const store = createStore<OSState>()((set, get) => ({
  ...initialState(typeof window === 'undefined' ? '/' : window.location.pathname),
  islandAvailable: true,
  lastBuilding: null,
  nav: 'replace',
  focusRequest: null,

  open: (id) => set({ ...withOpened(get(), id), nav: 'push', focusRequest: id }),
  close: (id) => {
    const windows = get().windows.filter((w) => w.id !== id)
    set({ windows, nav: 'replace', focusRequest: topWindow(windows)?.id ?? null })
  },
  focus: (id) => {
    const { windows, zTop } = get()
    if (topWindow(windows)?.id === id) return
    set({ windows: windows.map((w) => (w.id === id ? { ...w, z: zTop + 1 } : w)), zTop: zTop + 1, nav: 'replace' })
  },
  move: (id, x, y) => set({ windows: get().windows.map((w) => (w.id === id ? { ...w, x, y } : w)) }),
  // Back/forward: switch scene and bring the path's windows to the front, without pushing history.
  showPath: (path) => {
    if (isIslandPath(path) && get().islandAvailable) return set({ scene: 'island', nav: 'replace' })
    const ids = windowsForPath(path)
    const next = ids.reduce<Pick<OSState, 'windows' | 'zTop'>>(withOpened, get())
    set({ ...next, scene: 'os', nav: 'replace', focusRequest: ids.at(-1) ?? null })
  },
  enterOS: (ids, building) =>
    set({
      ...layout(ids.length ? ids : windowsForPath('/os')),
      scene: 'os',
      lastBuilding: building ?? get().lastBuilding,
      nav: 'push',
      focusRequest: ids.at(-1) ?? null,
    }),
  toIsland: () => {
    if (get().islandAvailable) set({ scene: 'island', nav: 'push', focusRequest: null })
  },
  disableIsland: () => set({ islandAvailable: false, scene: 'os', nav: 'replace' }),
}))

export const useOS = bindStore(store)
