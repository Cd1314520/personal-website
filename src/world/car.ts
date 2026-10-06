// Board-game movement: the car hops between fixed spots (one at the island center, one at each
// building's door). Plain mutable state stepped every frame, so hopping never re-renders React.
import { BUILDINGS, type Building, type BuildingId, type BuildingModel } from '../config/buildings.ts'

export const ISLAND_HALF = 36

/** Footprint radius per building model; a building's spot sits just outside it. */
export const RADIUS: Record<BuildingModel, number> = { lab: 6.5, workshop: 6, tower: 5, dome: 6.5, hall: 6 }

export type Stop = { x: number; z: number; building: Building | null }

/** In front of a building, on the side facing the island center. */
function doorstep(b: Building): Stop {
  const [bx, bz] = b.position
  const len = Math.hypot(bx, bz) || 1
  const dist = RADIUS[b.model] + 3.5
  return { x: bx - (bx / len) * dist, z: bz - (bz / len) * dist, building: b }
}

export const STOPS: Stop[] = [{ x: 0, z: 0, building: null }, ...BUILDINGS.map(doorstep)]

// Screen directions in world space. The camera looks from +x,+z, so "up" on screen is -x,-z.
const R = Math.SQRT1_2
export const DIRS = {
  up: [-R, -R],
  down: [R, R],
  left: [-R, R],
  right: [R, -R],
} as const
export type Dir = keyof typeof DIRS

const MAX_ANGLE_COS = Math.cos((55 * Math.PI) / 180)

/** Closest spot roughly in that screen direction, or null at the edge of the board. */
export function neighbor(from: number, dir: Dir): number | null {
  const [dx, dz] = DIRS[dir]
  const here = STOPS[from]
  let best: number | null = null
  let bestScore = Infinity
  STOPS.forEach((s, i) => {
    if (i === from) return
    const vx = s.x - here.x
    const vz = s.z - here.z
    const d = Math.hypot(vx, vz)
    const cos = (vx * dx + vz * dz) / d
    if (cos < MAX_ANGLE_COS) return
    const score = d * (2 - cos) // prefer near, then straight ahead
    if (score < bestScore) {
      best = i
      bestScore = score
    }
  })
  return best
}

export const stopOf = (building: BuildingId) => STOPS.findIndex((s) => s.building?.id === building)

type Hop = { ax: number; az: number; to: number; t: number; duration: number; height: number }

export const car = {
  stop: 0,
  x: STOPS[0].x,
  y: 0,
  z: STOPS[0].z,
  heading: (3 * Math.PI) / 4,
  hop: null as Hop | null,
  /** One queued direction, so tapping keys quickly feels responsive. */
  queued: null as Dir | null,
  /** Building to go into once the current hop lands (set by clicking a building). */
  enterOnLand: null as BuildingId | null,
}

/** Hooks for sound effects (set by the scene; car.ts itself stays pure). */
export const carEvents: { hop?: () => void; land?: () => void } = {}

let reducedMotion = false
export const setReducedMotion = (on: boolean) => (reducedMotion = on)

/** Hop from wherever the car is now (even mid-air) to a spot. */
export function hopTo(to: number) {
  if (to === car.stop && !car.hop) return
  const b = STOPS[to]
  const d = Math.hypot(b.x - car.x, b.z - car.z)
  car.heading = Math.atan2(-(b.z - car.z), b.x - car.x)
  car.hop = {
    ax: car.x,
    az: car.z,
    to,
    t: 0,
    duration: reducedMotion ? 0.12 : 0.28 + d * 0.012,
    height: reducedMotion ? 0 : 1.4 + d * 0.06,
  }
  car.stop = to
  carEvents.hop?.()
}

export function hop(dir: Dir) {
  if (car.hop) {
    car.queued = dir
    return
  }
  const to = neighbor(car.stop, dir)
  if (to !== null) hopTo(to)
}

/** Advances the hop. Returns the building to enter when a hop that should end inside one lands. */
export function stepCar(dt: number): BuildingId | null {
  const h = car.hop
  if (!h) return null
  h.t = Math.min(h.t + dt / h.duration, 1)
  const b = STOPS[h.to]
  const k = h.t < 0.5 ? 2 * h.t * h.t : 1 - (-2 * h.t + 2) ** 2 / 2
  car.x = h.ax + (b.x - h.ax) * k
  car.z = h.az + (b.z - h.az) * k
  car.y = 4 * h.height * h.t * (1 - h.t)
  if (h.t < 1) return null

  car.hop = null
  car.y = 0
  carEvents.land?.()
  const enter = car.enterOnLand
  car.enterOnLand = null
  if (enter) return enter
  if (car.queued) {
    const dir = car.queued
    car.queued = null
    hop(dir)
  }
  return null
}

/** Building whose doorstep the car is standing on. */
export const currentBuilding = () => (car.hop ? null : (STOPS[car.stop].building ?? null))

/** Jump straight to a building's spot (used when coming back out of ChrisOS). */
export function parkAt(id: BuildingId) {
  const i = stopOf(id)
  if (i < 0) return
  car.stop = i
  car.x = STOPS[i].x
  car.z = STOPS[i].z
  car.y = 0
  car.hop = null
  car.queued = null
  car.enterOnLand = null
  car.heading = Math.atan2(STOPS[i].z, -STOPS[i].x) // facing the island center
}
