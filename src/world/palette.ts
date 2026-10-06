// Island palette (REDESIGN_PLAN §4) and shared materials.
import { MeshLambertMaterial } from 'three'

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

/** Height of each building model, for name tags. */
export const MODEL_HEIGHT = { lab: 11, workshop: 9, tower: 19, dome: 9, hall: 8 } as const
