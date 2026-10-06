// The island's current season/time look, blended over ~1 s when it changes. Plain mutable state
// stepped once per frame (like car.ts); lights, materials and particles read it in useFrame.
import { Color } from 'three'
import { SEASONS, TIMES, type Particle, type Sky } from '../config/sky.ts'

export type Look = ReturnType<typeof lookFor>

/** Everything the scene needs for one season + time, straight from config/sky.ts. */
export function lookFor({ season, time }: Sky) {
  const s = SEASONS[season]
  const t = TIMES[time]
  return {
    sky: time === 'night' ? s.skyNight : s.sky,
    hemiSky: t.hemi[0],
    hemiGround: t.hemi[1],
    sunColor: t.sun[0],
    top: s.top,
    road: s.road,
    grass: s.grass,
    trees: s.trees,
    flowers: s.flowers.colors,
    hemi: t.hemi[2],
    sun: t.sun[1],
    glow: t.glow,
    grassHeight: s.grassHeight,
    flowerAmount: s.flowers.amount,
    flowerLift: s.flowers.lift,
    snow: s.snow ? 1 : 0,
    particle: s.particles[time],
    particleColors: s.particles.colors,
  }
}

const COLORS = ['sky', 'hemiSky', 'hemiGround', 'sunColor', 'top', 'road', 'grass'] as const
const NUMBERS = ['hemi', 'sun', 'glow', 'grassHeight', 'flowerAmount', 'flowerLift', 'snow'] as const
/** Per second; 1 - e^-4 ≈ 98% of the way after one second. */
const RATE = 4

const color = () => new Color()
export const atmo = {
  ...(Object.fromEntries(COLORS.map((k) => [k, color()])) as Record<(typeof COLORS)[number], Color>),
  ...(Object.fromEntries(NUMBERS.map((k) => [k, 0])) as Record<(typeof NUMBERS)[number], number>),
  trees: [color(), color(), color()],
  flowers: [color(), color(), color(), color()],
  particle: null as Particle | null,
  particleColors: [] as readonly string[],
  /** 0..1: particles fade out, switch kind, then fade back in. */
  particleAmount: 0,
  started: false,
}

const tmp = new Color()
const EPS = 1e-3

function towardColor(c: Color, hex: string, k: number) {
  tmp.set(hex)
  if (Math.abs(c.r - tmp.r) + Math.abs(c.g - tmp.g) + Math.abs(c.b - tmp.b) < EPS) {
    c.copy(tmp)
    return false
  }
  c.lerp(tmp, k)
  return true
}

/**
 * Moves `atmo` toward `target`. Jumps on the first call and when `instant` (reduced motion).
 * Returns true while something is still changing, so callers can skip work once settled.
 */
export function stepAtmo(target: Look, dt: number, instant: boolean): boolean {
  const jump = instant || !atmo.started
  const k = jump ? 1 : 1 - Math.exp(-dt * RATE)
  atmo.started = true
  let moving = false

  for (const key of COLORS) moving = towardColor(atmo[key], target[key], k) || moving
  atmo.trees.forEach((c, i) => (moving = towardColor(c, target.trees[i], k) || moving))
  atmo.flowers.forEach((c, i) => (moving = towardColor(c, target.flowers[i], k) || moving))
  for (const key of NUMBERS) {
    const d = target[key] - atmo[key]
    if (Math.abs(d) < EPS) atmo[key] = target[key]
    else {
      atmo[key] += d * k
      moving = true
    }
  }

  const want = target.particle ? 1 : 0
  if (atmo.particle !== target.particle || atmo.particleColors !== target.particleColors) {
    // Fade the old kind out (or jump), then swap.
    atmo.particleAmount = jump ? 0 : Math.max(0, atmo.particleAmount - dt * 2)
    if (atmo.particleAmount === 0) {
      atmo.particle = target.particle
      atmo.particleColors = target.particleColors
      atmo.particleAmount = jump ? want : 0
    }
    moving = true
  } else if (atmo.particleAmount !== want) {
    atmo.particleAmount = jump ? want : Math.min(want, atmo.particleAmount + dt * 1.5)
    moving = true
  }
  return moving
}
