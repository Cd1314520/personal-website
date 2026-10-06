// Island palette (REDESIGN_PLAN §4) and shared materials.
import { AdditiveBlending, DoubleSide, MeshBasicMaterial, MeshLambertMaterial } from 'three'

export const C = {
  sky: '#F2AE72',
  top: '#F8D2A6',
  sideL: '#E09A5E',
  sideR: '#C97F45',
  road: '#ECBB8C',
  dash: '#FFF3E2',
  wall: '#FFF6EA',
  tree: '#D9763A',
  ink: '#3A2213',
  brown: '#6B3F22',
  car: '#2D5BD8',
  glass: '#9DB6F2',
}

const mats = new Map<string, MeshLambertMaterial>()
/** One shared flat-shaded material per color. */
export const mat = (color: string) => {
  let m = mats.get(color)
  if (!m) mats.set(color, (m = new MeshLambertMaterial({ color, flatShading: true })))
  return m
}

const lambert = (color: string, extra?: ConstructorParameters<typeof MeshLambertMaterial>[0]) =>
  new MeshLambertMaterial({ color, flatShading: true, ...extra })
/** Fake light on the ground (no real lights): additive, faded in at night. */
const glowDecal = (color: string) =>
  new MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })

/** Materials that follow the season and time of day; the Atmosphere component updates them each frame. */
export const SEASONAL = {
  top: lambert(C.top),
  road: lambert(C.road),
  grass: lambert(C.tree, { side: DoubleSide }),
  trees: [lambert(C.tree), lambert(C.tree), lambert(C.tree)],
  flowers: [lambert(C.dash), lambert(C.dash), lambert(C.dash), lambert(C.dash)],
  snow: lambert('#FFFFFF'),
  /** Windows and doors: dark glass by day, warm light at night. */
  window: lambert(C.ink, { emissive: '#FFC36A', emissiveIntensity: 0 }),
  /** Street lamp heads and headlights. */
  lamp: lambert(C.dash, { emissive: '#FFE6A8', emissiveIntensity: 0 }),
  pool: glowDecal('#FFC870'),
  beam: glowDecal('#FFE9A8'),
}

/** Height of each building model, for name tags. */
export const MODEL_HEIGHT = { lab: 11, workshop: 9, tower: 19, dome: 9, hall: 8 } as const
