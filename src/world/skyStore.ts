// Which season and time the island shows: automatic from the visitor's date and clock, or their own
// pick from the HUD (remembered in localStorage). Client-only state; the server renders "not yet known".
import { createStore } from 'zustand/vanilla'
import { autoSky, SEASON_IDS, TIME_IDS, type SeasonId, type Sky, type TimeId } from '../config/sky.ts'
import { bindStore } from '../lib/bindStore.ts'

export type SkyPick = { season: SeasonId | 'auto'; time: TimeId | 'auto' }

type SkyState = {
  pick: SkyPick
  /** What "auto" means right now; null until the client has a clock. */
  auto: Sky | null
  /** What the island shows. */
  sky: Sky | null
  /** Load the saved pick and read the clock (call once on the client). */
  init: () => void
  /** Re-read the clock, e.g. every minute, so 19:00 turns into night while the visitor is here. */
  tick: () => void
  setPick: (p: Partial<SkyPick>) => void
}

const KEY = 'island-sky'
const AUTO: SkyPick = { season: 'auto', time: 'auto' }

function load(): SkyPick {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<SkyPick> | null
    return {
      season: SEASON_IDS.includes(v?.season as SeasonId) ? (v!.season as SeasonId) : 'auto',
      time: TIME_IDS.includes(v?.time as TimeId) ? (v!.time as TimeId) : 'auto',
    }
  } catch {
    return AUTO
  }
}

function save(p: SkyPick) {
  try {
    if (p.season === 'auto' && p.time === 'auto') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    // Storage blocked (private mode etc.): the pick just lasts for this visit.
  }
}

const resolve = (p: SkyPick, auto: Sky): Sky => ({
  season: p.season === 'auto' ? auto.season : p.season,
  time: p.time === 'auto' ? auto.time : p.time,
})

const store = createStore<SkyState>()((set, get) => ({
  pick: AUTO,
  auto: null,
  sky: null,
  init: () => {
    const pick = load()
    const auto = autoSky(new Date())
    set({ pick, auto, sky: resolve(pick, auto) })
  },
  tick: () => {
    const { pick, auto: prev } = get()
    const auto = autoSky(new Date())
    if (auto.season !== prev?.season || auto.time !== prev?.time) set({ auto, sky: resolve(pick, auto) })
  },
  setPick: (p) => {
    const pick = { ...get().pick, ...p }
    save(pick)
    const auto = get().auto ?? autoSky(new Date())
    set({ pick, auto, sky: resolve(pick, auto) })
  },
}))

export const useSky = bindStore(store)
