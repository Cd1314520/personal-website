// Kinematic car: plain mutable state stepped every frame (no React re-renders while driving).
import { BUILDINGS, type Building, type BuildingModel } from '../config/buildings.ts'

export const ISLAND_HALF = 36

/** Footprint radius per building model, used for collisions and the "press E" range. */
export const RADIUS: Record<BuildingModel, number> = { lab: 6.5, workshop: 6, tower: 5, dome: 6.5, hall: 6 }
export const ENTER_RANGE = 5

export const car = { x: 3, z: 3, heading: (3 * Math.PI) / 4, speed: 0 }

export const keys = { up: false, down: false, left: false, right: false }

const MAX_SPEED = 15
const MAX_REVERSE = -6
const ACCEL = 20
const BRAKE = 30
const DRAG = 1.6
const TURN = 2.6
const CAR_R = 1.3

export function stepCar(dt: number) {
  const throttle = (keys.up ? 1 : 0) - (keys.down ? 1 : 0)
  if (throttle > 0) car.speed += (car.speed < 0 ? BRAKE : ACCEL) * dt
  else if (throttle < 0) car.speed -= (car.speed > 0 ? BRAKE : ACCEL) * dt
  else car.speed -= car.speed * DRAG * dt
  car.speed = Math.min(Math.max(car.speed, MAX_REVERSE), MAX_SPEED)
  if (Math.abs(car.speed) < 0.05 && !throttle) car.speed = 0

  const steer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0)
  car.heading += steer * TURN * dt * Math.sign(car.speed) * Math.min(1, Math.abs(car.speed) / 4)

  car.x += Math.cos(car.heading) * car.speed * dt
  car.z -= Math.sin(car.heading) * car.speed * dt

  for (const b of BUILDINGS) {
    const dx = car.x - b.position[0]
    const dz = car.z - b.position[1]
    const min = RADIUS[b.model] + CAR_R
    const d = Math.hypot(dx, dz)
    if (d < min && d > 0) {
      car.x = b.position[0] + (dx / d) * min
      car.z = b.position[1] + (dz / d) * min
      car.speed *= -0.25
    }
  }
  const edge = ISLAND_HALF - 2
  if (Math.abs(car.x) > edge || Math.abs(car.z) > edge) car.speed *= 0.5
  car.x = Math.min(Math.max(car.x, -edge), edge)
  car.z = Math.min(Math.max(car.z, -edge), edge)
}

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
  car.x = bx - (bx / len) * dist
  car.z = bz - (bz / len) * dist
  car.heading = Math.atan2(bz / len, -bx / len)
  car.speed = 0
}
