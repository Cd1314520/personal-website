// Season + day/night in the scene: lights, sky color, seasonal materials, stars and moon, and weather
// particles. All of it reads the blended `atmo` state; nothing here re-renders React when the sky changes.
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PointsMaterial,
  Vector3,
  type DirectionalLight,
  type Group,
  type HemisphereLight,
  type InstancedMesh,
} from 'three'
import { autoSky, type Particle, type Sky } from '../config/sky.ts'
import { atmo, lookFor, stepAtmo, type Look } from './atmosphere.ts'
import { ISLAND_HALF } from './car.ts'
import { GRASS, rng } from './layout.ts'
import { SEASONAL } from './palette.ts'
import { useSky } from './skyStore.ts'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Copies the blended look into lights and the shared seasonal materials. */
function apply(hemi: HemisphereLight | null, sun: DirectionalLight | null) {
  if (hemi) {
    hemi.color.copy(atmo.hemiSky)
    hemi.groundColor.copy(atmo.hemiGround)
    hemi.intensity = atmo.hemi
  }
  if (sun) {
    sun.color.copy(atmo.sunColor)
    sun.intensity = atmo.sun
  }
  const M = SEASONAL
  M.top.color.copy(atmo.top)
  M.road.color.copy(atmo.road)
  M.grass.color.copy(atmo.grass)
  M.trees.forEach((m, i) => m.color.copy(atmo.trees[i]))
  M.flowers.forEach((m, i) => m.color.copy(atmo.flowers[i]))
  M.window.emissiveIntensity = atmo.glow
  M.lamp.emissiveIntensity = atmo.glow
  M.pool.opacity = 0.24 * atmo.glow
  M.beam.opacity = 0.3 * atmo.glow
  M.pool.visible = M.beam.visible = atmo.glow > 0.01
}

/** Lights + background + seasonal materials. Runs before every other frame callback (priority -1). */
export function Atmosphere() {
  const hemi = useRef<HemisphereLight>(null)
  const sun = useRef<DirectionalLight>(null)
  const reduced = useMemo(() => reducedMotion(), [])
  const target = useRef<{ sky: Sky | null; look: Look } | null>(null)

  useFrame((_, dt) => {
    const sky = useSky.getState().sky
    if (!target.current || target.current.sky !== sky)
      target.current = { sky, look: lookFor(sky ?? autoSky(new Date())) }
    if (stepAtmo(target.current.look, Math.min(dt, 0.1), reduced)) apply(hemi.current, sun.current)
  }, -1)

  return (
    <>
      {/* The background is the live blended color object itself. */}
      <primitive object={atmo.sky} attach="background" />
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={sun}
        position={[-18, 40, 26]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-bias={-0.0005}
      />
    </>
  )
}

// Night sky resources (one island, so module-level is fine).
const STARS = (() => {
  const r = rng(7)
  const pos: number[] = []
  for (let i = 0; i < 260; i++) {
    // Random directions on a sphere around the camera.
    const u = r() * 2 - 1
    const a = r() * Math.PI * 2
    const s = Math.sqrt(1 - u * u)
    pos.push(Math.cos(a) * s * 300, u * 300, Math.sin(a) * s * 300)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  return g
})()
const starMat = new PointsMaterial({
  color: '#FFF3E2',
  size: 2.5,
  sizeAttenuation: false,
  transparent: true,
  depthWrite: false,
})
const moonMat = new MeshBasicMaterial({ color: '#FFF3E2', transparent: true, depthWrite: false })
const haloMat = new MeshBasicMaterial({ color: '#FFF3E2', transparent: true, depthWrite: false })
const basis = { back: new Vector3(), up: new Vector3(), right: new Vector3() }

/** Stars and a moon, faded in at night. They ride along with the camera so they sit "in the sky". */
export function NightSky() {
  const group = useRef<Group>(null)
  const moon = useRef<Group>(null)
  const camera = useThree((s) => s.camera)

  useFrame(() => {
    const g = group.current
    if (!g) return
    g.visible = atmo.glow > 0.01
    if (!g.visible) return
    starMat.opacity = 0.85 * atmo.glow
    moonMat.opacity = atmo.glow
    haloMat.opacity = 0.12 * atmo.glow
    g.position.copy(camera.position)
    // Moon: top right of the view, far behind the island.
    camera.matrixWorld.extractBasis(basis.right, basis.up, basis.back)
    moon.current?.position
      .copy(basis.back)
      .multiplyScalar(-280)
      .addScaledVector(basis.up, 64)
      .addScaledVector(basis.right, 84)
    moon.current?.quaternion.copy(camera.quaternion)
  })

  return (
    <group ref={group} visible={false}>
      <points geometry={STARS} material={starMat} renderOrder={-2} />
      <group ref={moon}>
        <mesh material={haloMat} renderOrder={-2}>
          <circleGeometry args={[16, 24]} />
        </mesh>
        <mesh material={moonMat} renderOrder={-1}>
          <circleGeometry args={[8.5, 24]} />
        </mesh>
      </group>
    </group>
  )
}

/** How each kind of particle moves. */
const MOTION: Record<Particle, { fall: number; sway: number; wind: number; size: [number, number]; spin: number }> = {
  petal: { fall: 1.3, sway: 1.2, wind: 0.6, size: [0.26, 0.16], spin: 2.2 },
  leaf: { fall: 1.9, sway: 1.5, wind: 1.4, size: [0.34, 0.2], spin: 2.8 },
  snow: { fall: 1.5, sway: 0.6, wind: 0.2, size: [0.17, 0.17], spin: 0 },
  firefly: { fall: 0, sway: 1.4, wind: 0, size: [0.22, 0.22], spin: 0 },
}
const MAX = 240
const TOP = 26

const particleGeo = new CircleGeometry(1, 5)
const particleMat = new MeshLambertMaterial({ side: DoubleSide, emissive: '#000000' })
/** Start position + phase per particle; positions drift every frame. */
const SEEDS = (() => {
  const r = rng(99)
  const H = ISLAND_HALF
  return Array.from({ length: MAX }, () => ({ x: (r() * 2 - 1) * H, y: r() * TOP, z: (r() * 2 - 1) * H, p: r() * 100 }))
})()
const dummy = new Object3D()
const tint = new Color()

function stepParticles(m: InstancedMesh, k: Particle, count: number, t: number, dt: number, facing: Object3D) {
  const f = MOTION[k]
  const H = ISLAND_HALF
  for (let i = 0; i < count; i++) {
    const s = SEEDS[i]
    let size = atmo.particleAmount
    if (k === 'firefly') {
      // Hover over the grass and blink.
      const [gx, gz] = GRASS[i % GRASS.length]
      dummy.position.set(
        gx + Math.sin(t * 0.3 + s.p) * f.sway,
        1.2 + Math.sin(t * 0.8 + s.p) * 0.8,
        gz + Math.cos(t * 0.27 + s.p) * f.sway,
      )
      size *= Math.max(0, Math.sin(t * 2.2 + s.p * 3)) * 0.8 + 0.2
    } else {
      s.y -= f.fall * dt
      s.x += f.wind * dt
      if (s.y < 0) s.y += TOP
      if (s.x > H) s.x -= 2 * H
      dummy.position.set(s.x + Math.sin(t * 0.7 + s.p) * f.sway, s.y, s.z + Math.cos(t * 0.6 + s.p) * f.sway * 0.6)
    }
    if (f.spin) dummy.rotation.set(t * f.spin + s.p, s.p * 2, t * f.spin * 0.7)
    else dummy.quaternion.copy(facing.quaternion)
    dummy.scale.set(f.size[0] * size, f.size[1] * size, 1)
    dummy.updateMatrix()
    m.setMatrixAt(i, dummy.matrix)
  }
  m.count = count
  m.instanceMatrix.needsUpdate = true
}

/**
 * Petals, leaves, snow or fireflies: one instanced mesh of tiny pentagons. `budget` is the count on
 * this device (lower on weak GPUs, 0 with reduced motion).
 */
export function Weather({ budget }: { budget: number }) {
  const mesh = useRef<InstancedMesh>(null)
  const camera = useThree((s) => s.camera)
  const kind = useRef('')

  useFrame((state, dt) => {
    const m = mesh.current
    if (!m) return
    const k = atmo.particle
    m.visible = !!k && budget > 0 && atmo.particleAmount > 0
    if (!k || !m.visible) return

    // New kind: recolor (fireflies glow on their own).
    const key = k + atmo.particleColors.join()
    if (kind.current !== key) {
      kind.current = key
      for (let i = 0; i < MAX; i++) m.setColorAt(i, tint.set(atmo.particleColors[i % atmo.particleColors.length]))
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      particleMat.emissive.set(k === 'firefly' ? '#FFD95A' : '#000000')
    }
    const count = k === 'firefly' ? Math.round(budget / 4) : budget
    stepParticles(m, k, count, state.clock.elapsedTime, Math.min(dt, 0.1), camera)
  })

  return <instancedMesh ref={mesh} args={[particleGeo, particleMat, MAX]} frustumCulled={false} visible={false} />
}
