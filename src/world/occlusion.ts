// Fading out a building that stands between the camera and the car (e.g. the Research Center dome
// when the car waits at its door). Buildings share materials, so a fading building swaps its meshes to
// see-through copies and swaps back once it is opaque again.
import type { Material, Mesh, MeshLambertMaterial, Object3D } from 'three'
import { BUILDINGS, type BuildingId } from '../config/buildings.ts'
import { RADIUS } from './car.ts'
import { MODEL_HEIGHT } from './palette.ts'

/** The building hiding point P from the camera at C, or null. Buildings are treated as cylinders. */
export function occluder(px: number, py: number, pz: number, cx: number, cy: number, cz: number): BuildingId | null {
  const len = Math.hypot(cx - px, cy - py, cz - pz)
  const [ux, uy, uz] = [(cx - px) / len, (cy - py) / len, (cz - pz) / len]
  for (const b of BUILDINGS) {
    const r = RADIUS[b.model] + 0.5
    for (let t = 0; t < len; t += 0.5) {
      if (py + uy * t > MODEL_HEIGHT[b.model]) break
      if (Math.hypot(px + ux * t - b.position[0], pz + uz * t - b.position[1]) < r) return b.id
    }
  }
  return null
}

const seeThrough = new Map<Material, MeshLambertMaterial>()
function seeThroughOf(m: Material) {
  let f = seeThrough.get(m)
  if (!f) {
    f = m.clone() as MeshLambertMaterial
    f.transparent = true
    f.depthWrite = false
    seeThrough.set(m, f)
  }
  return f
}

/** Sets a building's opacity (1 = its normal shared materials). Keeps season/night colors in sync. */
export function setOpacity(root: Object3D, alpha: number) {
  root.traverse((o) => {
    const mesh = o as Mesh
    if (!mesh.isMesh || Array.isArray(mesh.material)) return
    const orig = (mesh.userData.orig ??= mesh.material) as MeshLambertMaterial
    if (alpha >= 1) {
      mesh.material = orig
      return
    }
    const f = seeThroughOf(orig)
    f.opacity = alpha * orig.opacity
    f.color.copy(orig.color)
    if (orig.emissive) f.emissiveIntensity = orig.emissiveIntensity
    mesh.material = f
  })
}
