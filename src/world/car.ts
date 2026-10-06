// The car hops one step at a time in screen directions (W = up the screen, D = right, …), Crossy Road
// style. Plain mutable state stepped every frame, so nothing re-renders while moving.
import { BUILDINGS, type Building, type BuildingModel } from '../config/buildings.ts'

export const ISLAND_HALF = 36

/** Footprint radius per building model, used for collisions and the "press E" range. */
export const RADIUS: Record<BuildingModel, number> = { lab: 6.5, workshop: 6, tower: 5, dome: 6.5, hall: 6 }
export const ENTER_RANGE = 5

export type Dir = 'up' | 'down' | 'left' | 'right'

// The camera looks from +x,+z, so "up the screen" is world (-x,-z) and "right" is (+x,-z).
// One hop moves 3 units along both axes: from the center, 3 hops up lands at the Robot Lab door.
const STEP = 3
const MOVES: Record<Dir, [number, number]> = { up: [-1, -1], down: [1, 1], left: [-1, 1], right: [1, -1] }
// Heading is the car's yaw; its nose points along (cos h, -sin h) in world x/z.
const HEADINGS: Record<Dir, number> = {
  up: (3 * Math.PI) / 4,
  right: Math.PI / 4,
  down: -Math.PI / 4,
  left: (-3 * Math.PI) / 4,
}

const HOP_S = 0.2
const HOP_HEIGHT = 1.4
const BUMP_HEIGHT = 0.5
const CAR_R = 1.3

export const car = { x: 0, z: 0, y: 0, heading: HEADINGS.up }

/** Keys currently held; holding one keeps hopping. */
export const keys: Record<Dir, boolean> = { up: false, down: false, left: false, right: false }

let hop: { fromX: number; fromZ: number; toX: number; toZ: number; height: number; t: number } | null = null
let queued: Dir | null = null

/** A key press: remembered even if released before the next frame, so quick taps always hop. */
export function press(dir: Dir) {
  queued = dir
}

function blocked(x: number, z: number) {
  const edge = ISLAND_HALF - 2
  if (Math.abs(x) > edge || Math.abs(z) > edge) return true
  return BUILDINGS.some((b) => Math.hypot(x - b.position[0], z - b.position[1]) < RADIUS[b.model] + CAR_R)
}

function startHop(dir: Dir) {
  const [mx, mz] = MOVES[dir]
  const toX = car.x + mx * STEP
  const toZ = car.z + mz * STEP
  car.heading = HEADINGS[dir]
  // Something in the way: hop on the spot instead.
  hop = blocked(toX, toZ)
    ? { fromX: car.x, fromZ: car.z, toX: car.x, toZ: car.z, height: BUMP_HEIGHT, t: 0 }
    : { fromX: car.x, fromZ: car.z, toX, toZ, height: HOP_HEIGHT, t: 0 }
}

export function stepCar(dt: number) {
  if (hop) {
    hop.t = Math.min(hop.t + dt / HOP_S, 1)
    car.x = hop.fromX + (hop.toX - hop.fromX) * hop.t
    car.z = hop.fromZ + (hop.toZ - hop.fromZ) * hop.t
    car.y = Math.sin(Math.PI * hop.t) * hop.height
    if (hop.t < 1) return
    hop = null
    car.y = 0
  }
  const held = (Object.keys(keys) as Dir[]).find((d) => keys[d])
  const next = queued ?? held
  queued = null
  if (next) startHop(next)
}

/** True between hops; used to keep the "press E" card from flickering mid-air. */
export const isHopping = () => hop !== null

export function nearestBuilding(): Building | null {
  let best: Building | null = null
  let bestD = Infinity
  for (const b of BUILDINGS) {
    const d = Math.hypot(car.x - b.position[0], car.z - b.position[1]) - RADIUS[b.model]
    if (d < ENTER_RANGE && d < bestD) {
      best = b
      bestD = d
    }
  }
  return best
}

/** Park the car in front of a building, facing the island center (used when leaving ChrisOS). */
export function parkAt(b: Building) {
  const [bx, bz] = b.position
  const len = Math.hypot(bx, bz) || 1
  const dist = RADIUS[b.model] + 3.5
  hop = null
  queued = null
  car.x = bx - (bx / len) * dist
  car.z = bz - (bz / len) * dist
  car.y = 0
  car.heading = Math.atan2(bz / len, -bx / len)
}
