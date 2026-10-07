// Where the small things go: trees, street lamps, grass and flowers. All generated from the building
// list and hop spots, so moving or adding a building never needs hand-placed decor.
import { BUILDINGS } from '../config/buildings.ts'
import { LANDMARKS } from '../config/landmarks.ts'
import { ISLAND_HALF, RADIUS, STOPS } from './car.ts'

type XZ = [number, number]

// Hand-placed so trees never land on roads, buildings or hop spots. [x, z, scale]
export const TREES: [number, number, number][] = [
  [-26, -27, 1.1],
  [-7, -28, 0.9],
  [-28, -11, 1],
  [8, -27, 1],
  [27, -27, 1.2],
  [28, -6, 0.9],
  [26, 27, 1],
  [6, 28, 1.1],
  [-20, 31, 0.9],
  [-27, 26, 1],
  [-29, 22, 0.8],
  [29, 8, 1],
  [-5, -16, 0.8],
  [30, -14, 0.9],
  [-27, -6, 0.8],
  [16, 5, 0.7],
]

const ROAD_HALF = 3.8
const onRoad = (x: number, z: number) => Math.abs(x) < ROAD_HALF || Math.abs(z) < ROAD_HALF
/** Distance from a point to the nearest building's footprint edge (negative = inside). Includes the
 *  scaffolding side (+x) that active buildings get. */
const buildingClearance = (x: number, z: number) =>
  Math.min(
    ...BUILDINGS.flatMap((b) => [
      Math.hypot(x - b.position[0], z - b.position[1]) - RADIUS[b.model],
      Math.hypot(x - b.position[0] - 6, z - b.position[1]) - 4.5,
    ]),
    ...LANDMARKS.map((l) => Math.hypot(x - l.position[0], z - l.position[1]) - l.radius),
  )

/** Distance from a point to the nearest straight line the car can hop along (between any two spots). */
const hopClearance = (x: number, z: number) => {
  let best = Infinity
  for (const a of STOPS)
    for (const b of STOPS) {
      if (a === b) continue
      const [dx, dz] = [b.x - a.x, b.z - a.z]
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)))
      best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t))
    }
  return best
}

/** One lamp next to each building's hop spot, in the clearest of 8 directions. */
export const LAMPS: XZ[] = [
  ...STOPS.filter((s) => s.building).map((s): XZ => {
    const options = Array.from({ length: 8 }, (_, i): XZ => {
      const a = (i * Math.PI) / 4
      return [s.x + Math.cos(a) * 3.2, s.z + Math.sin(a) * 3.2]
    })
    const score = ([x, z]: XZ) =>
      onRoad(x, z)
        ? -99
        : Math.min(
            buildingClearance(x, z),
            hopClearance(x, z) - 1,
            ...TREES.map(([tx, tz]) => Math.hypot(x - tx, z - tz) - 2),
          )
    return options.reduce((best, o) => (score(o) > score(best) ? o : best))
  }),
]

/** Small deterministic PRNG so the scatter is the same on every visit. */
export function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const blocked = (x: number, z: number) =>
  onRoad(x, z) ||
  buildingClearance(x, z) < 1.6 ||
  STOPS.some((s) => Math.hypot(x - s.x, z - s.z) < 3.5) ||
  TREES.some(([tx, tz, k]) => Math.hypot(x - tx, z - tz) < 1.9 * k) ||
  LAMPS.some(([lx, lz]) => Math.hypot(x - lx, z - lz) < 0.9)

/** `count` free spots on the grass, away from roads, buildings, spots, trees and lamps. */
export function scatter(count: number, seed: number): XZ[] {
  const r = rng(seed)
  const edge = ISLAND_HALF - 1.2
  const out: XZ[] = []
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const x = (r() * 2 - 1) * edge
    const z = (r() * 2 - 1) * edge
    if (!blocked(x, z)) out.push([x, z])
  }
  return out
}

/** Grass tufts: [x, z, rotation, scale]. */
export const GRASS = scatter(140, 4242).map(([x, z], i): [number, number, number, number] => [
  x,
  z,
  (i * 2.39996) % (Math.PI * 2),
  0.8 + ((i * 7) % 5) * 0.1,
])

/** Flower / fallen-leaf spots: [x, z, rotation]. */
export const FLOWERS = scatter(160, 9001).map(([x, z], i): [number, number, number] => [
  x,
  z,
  (i * 1.618) % (Math.PI * 2),
])
