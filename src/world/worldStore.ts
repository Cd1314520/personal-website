import { createStore } from 'zustand/vanilla'
import { BUILDINGS, type BuildingId } from '../config/buildings.ts'
import { bindStore } from '../lib/bindStore.ts'
import { useOS } from '../store.ts'

export type Transition = { building: BuildingId; phase: 'push' | 'boot'; short: boolean; reduced: boolean }

type WorldState = {
  /** Building the car is close enough to enter. */
  near: BuildingId | null
  /** Tour mode: no driving, ‹ › moves the camera between buildings. Default on touch screens. */
  tour: boolean
  tourIndex: number
  transition: Transition | null
  setNear: (id: BuildingId | null) => void
  setTour: (on: boolean) => void
  cycleTour: (delta: number) => void
  enter: (id: BuildingId) => void
  boot: () => void
  finish: () => void
}

export const PUSH_FULL_S = 1.2
export const PUSH_SHORT_S = 0.45

let enteredBefore = false

const store = createStore<WorldState>()((set, get) => ({
  near: null,
  tour: false,
  tourIndex: 0,
  transition: null,

  setNear: (near) => {
    if (get().near !== near) set({ near })
  },
  setTour: (tour) => set({ tour }),
  cycleTour: (delta) => set({ tourIndex: (get().tourIndex + delta + BUILDINGS.length) % BUILDINGS.length }),
  // Camera push-in → "booting" screen → ChrisOS. Full length the first time, short after; skippable.
  enter: (building) => {
    if (get().transition) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const short = enteredBefore
    const transition: Transition = { building, phase: reduced ? 'boot' : 'push', short, reduced }
    set({ transition })
    enteredBefore = true
    // The camera rig advances the push-in each frame; if frames stall (background tab), move on anyway.
    setTimeout(
      () => {
        if (get().transition === transition) get().boot()
      },
      (short ? PUSH_SHORT_S : PUSH_FULL_S) * 1000 + 250,
    )
  },
  boot: () => {
    const t = get().transition
    if (t && t.phase === 'push') set({ transition: { ...t, phase: 'boot' } })
  },
  finish: () => {
    const t = get().transition
    if (!t) return
    set({ transition: null })
    useOS.getState().enterOS([`folder:${t.building}`], t.building)
  },
}))

export const useWorld = bindStore(store)
