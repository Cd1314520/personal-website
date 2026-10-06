import { useSyncExternalStore } from 'react'
import { createStore } from 'zustand/vanilla'
import { windowsForPath, type WinId } from './routes.ts'

export type ResumeVersion = 'robotics' | 'ai' | 'ee'

export type Win = { id: WinId; x: number; y: number; z: number }

type OSState = {
  windows: Win[]
  zTop: number
  /** How the URL sync should record the next top-window change. */
  nav: 'push' | 'replace'
  /** Window that should receive keyboard focus on its next render. */
  focusRequest: WinId | null
  resumeVersion: ResumeVersion
  open: (id: WinId) => void
  close: (id: WinId) => void
  focus: (id: WinId) => void
  move: (id: WinId, x: number, y: number) => void
  showPath: (path: string) => void
  setResumeVersion: (v: ResumeVersion) => void
}

// Cascade so a new window never fully hides the one behind it.
const slot = (i: number) => ({ x: 132 + (i % 7) * 56, y: 20 + (i % 7) * 44 })

// The default desktop (terminal + About) sits side by side; Window clamps x to the viewport.
const HOME_LAYOUT = [
  { x: 132, y: 20 },
  { x: 800, y: 72 },
]

export function initialWindows(path: string): Pick<OSState, 'windows' | 'zTop'> {
  const ids = windowsForPath(path)
  const pos = (i: number) => (ids[0] === 'terminal' ? HOME_LAYOUT[i] : slot(i))
  return { windows: ids.map((id, i) => ({ id, ...pos(i), z: i + 1 })), zTop: ids.length }
}

export const topWindow = (windows: Win[]) =>
  windows.reduce<Win | undefined>((top, w) => (!top || w.z > top.z ? w : top), undefined)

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
  ...initialWindows(typeof window === 'undefined' ? '/' : window.location.pathname),
  nav: 'replace',
  focusRequest: null,
  resumeVersion: 'robotics',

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
  // Back/forward: bring the path's windows to the front in one update, without pushing history.
  showPath: (path) => {
    const ids = windowsForPath(path)
    const next = ids.reduce<Pick<OSState, 'windows' | 'zTop'>>(withOpened, get())
    set({ ...next, nav: 'replace', focusRequest: ids.at(-1) ?? null })
  },
  setResumeVersion: (resumeVersion) => set({ resumeVersion }),
}))

/**
 * React binding for the store. Unlike zustand's `create`, the server snapshot is the *current* state,
 * so each prerendered route renders its own windows (and hydration sees the same initial state).
 */
export const useOS = Object.assign(<T>(selector: (s: OSState) => T): T => {
  const get = () => selector(store.getState())
  return useSyncExternalStore(store.subscribe, get, get)
}, store)
