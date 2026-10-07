import { createStore } from 'zustand/vanilla'
import type { BuildingId } from '../config/buildings.ts'
import { LANDMARKS, type Landmark } from '../config/landmarks.ts'
import { bindStore } from '../lib/bindStore.ts'
import { useOS } from '../store.ts'
import { car, hopTo, stopOf } from './car.ts'
import { play } from './sound.ts'

export type Transition = { building: BuildingId; phase: 'push' | 'boot'; short: boolean; reduced: boolean }

type WorldState = {
  /** Building whose doorstep the car is standing on. */
  near: BuildingId | null
  transition: Transition | null
  /** When the car last honked (performance.now()), for the bubble and the squash. */
  honkedAt: number
  /** The "Beep beep!" bubble is up. */
  honking: boolean
  honk: () => void
  setNear: (id: BuildingId | null) => void
  /** Click/tap on a building: hop to its doorstep (if not there yet), then go inside. */
  visit: (id: BuildingId) => void
  enter: (id: BuildingId) => void
  boot: () => void
  finish: () => void
}

export const PUSH_FULL_S = 1.2
export const PUSH_SHORT_S = 0.45

let enteredBefore = false

const store = createStore<WorldState>()((set, get) => ({
  near: null,
  transition: null,
  honkedAt: 0,
  honking: false,

  honk: () => {
    if (get().transition) return
    const at = performance.now()
    set({ honkedAt: at, honking: true })
    setTimeout(() => get().honkedAt === at && set({ honking: false }), 1100)
    play('honk')
  },

  setNear: (near) => {
    if (get().near !== near) set({ near })
  },
  visit: (id) => {
    if (get().transition) return
    const stop = stopOf(id)
    if (car.stop === stop && !car.hop) return get().enter(id)
    car.enterOnLand = id
    car.queued = null
    hopTo(stop)
  },
  // Camera push-in → "booting" screen → ChrisOS. Full length the first time, short after; skippable.
  enter: (building) => {
    if (get().transition) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const short = enteredBefore
    const transition: Transition = { building, phase: reduced ? 'boot' : 'push', short, reduced }
    set({ transition })
    play('enter')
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

/** Landmarks open their content entry straight away (no building to fly into). */
export function openLandmark(id: Landmark['id']) {
  if (store.getState().transition) return
  const l = LANDMARKS.find((x) => x.id === id)!
  useOS.getState().enterOS([`entry:${l.entry}`])
}
