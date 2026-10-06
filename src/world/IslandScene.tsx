// The WebGL island. Lazy-loaded so ChrisOS routes never download three.js.
import { Html, PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import { Vector3, type Group } from 'three'
import { BUILDINGS } from '../config/buildings.ts'
import { content } from '../content/index.ts'
import { car, isHopping, nearestBuilding, RADIUS, stepCar } from './car.ts'
import { BuildingMesh, Car, Ground, Trees } from './models.tsx'
import { C, MODEL_HEIGHT } from './palette.ts'
import { PUSH_FULL_S, PUSH_SHORT_S, useWorld } from './worldStore.ts'

const FOLLOW = new Vector3(36, 41, 36)
const TOUR = new Vector3(27, 29, 27)
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

function CameraRig() {
  const camera = useThree((s) => s.camera)
  const look = useRef(new Vector3(car.x, 0, car.z))
  const push = useRef<{ start: number; from: Vector3; fromLook: Vector3 } | null>(null)
  const reduced = useMemo(() => reducedMotion(), [])
  const tmp = useMemo(() => ({ pos: new Vector3(), target: new Vector3() }), [])

  useFrame((state, dt) => {
    const w = useWorld.getState()
    const t = w.transition

    // Push-in: fly from wherever the camera is to the building's front door.
    if (t?.phase === 'push') {
      const b = BUILDINGS.find((x) => x.id === t.building)!
      if (!push.current) {
        push.current = { start: state.clock.elapsedTime, from: camera.position.clone(), fromLook: look.current.clone() }
      }
      const duration = t.short ? PUSH_SHORT_S : PUSH_FULL_S
      const k = easeInOut(Math.min((state.clock.elapsedTime - push.current.start) / duration, 1))
      const dir = tmp.pos.copy(FOLLOW).setY(0).normalize()
      const to = new Vector3(b.position[0], 3.2, b.position[1]).addScaledVector(dir, RADIUS[b.model] + 2.2)
      const toLook = tmp.target.set(b.position[0], 2.6, b.position[1])
      camera.position.lerpVectors(push.current.from, to, k)
      look.current.lerpVectors(push.current.fromLook, toLook, k)
      camera.lookAt(look.current)
      if (k >= 1) w.boot()
      return
    }
    push.current = null

    const b = w.tour ? BUILDINGS[w.tourIndex] : null
    const target = b ? tmp.target.set(b.position[0], 2, b.position[1]) : tmp.target.set(car.x, 0, car.z)
    const desired = tmp.pos.copy(target).add(b ? TOUR : FOLLOW)
    const k = reduced ? 1 : 1 - Math.exp(-dt * (b ? 3 : 4.5))
    camera.position.lerp(desired, k)
    look.current.lerp(target, k)
    camera.lookAt(look.current)
  })
  return null
}

function CarController() {
  const ref = useRef<Group>(null)
  useFrame((_, dt) => {
    const w = useWorld.getState()
    if (!w.tour && !w.transition) stepCar(Math.min(dt, 0.05))
    ref.current?.position.set(car.x, car.y, car.z)
    if (ref.current) ref.current.rotation.y = car.heading
    if (!isHopping()) w.setNear(w.tour || w.transition ? null : (nearestBuilding()?.id ?? null))
  })
  return <Car ref={ref} />
}

function Buildings() {
  const near = useWorld((s) => s.near)
  const tour = useWorld((s) => s.tour)
  const tourIndex = useWorld((s) => s.tourIndex)
  const focused = tour ? BUILDINGS[tourIndex].id : near
  // Scaffolding = a project still in progress in that building (generated from content).
  const active = useMemo(
    () =>
      new Set(content.entries.filter((e) => e.kind === 'project' && e.status === 'active').flatMap((e) => e.buildings)),
    [],
  )
  return BUILDINGS.map((b) => (
    <BuildingMesh key={b.id} b={b} active={active.has(b.id)}>
      <Html position={[0, MODEL_HEIGHT[b.model] + 1.5, 0]} center zIndexRange={[10, 0]} pointerEvents="none">
        <span className={`bld-label${focused === b.id ? ' is-focused' : ''}`}>{b.label}</span>
      </Html>
    </BuildingMesh>
  ))
}

export default function IslandScene({ active, onReady }: { active: boolean; onReady: () => void }) {
  const [dpr, setDpr] = useState(1.5)
  return (
    <Canvas
      className="island-gl"
      frameloop={active ? 'always' : 'never'}
      dpr={[1, dpr]}
      shadows
      flat
      camera={{ fov: 34, near: 1, far: 300, position: [car.x + FOLLOW.x, FOLLOW.y, car.z + FOLLOW.z] }}
      aria-hidden="true"
      onCreated={({ gl, scene, camera }) => {
        // Compile shaders up front, then reveal the canvas (it fades in over the sky color).
        gl.compile(scene, camera)
        requestAnimationFrame(onReady)
      }}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(2)} />
      <color attach="background" args={[C.sky]} />
      <hemisphereLight args={['#FFF3E2', '#C97F45', 1.6]} />
      <directionalLight
        position={[-18, 40, 26]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-bias={-0.0005}
      />
      <Ground />
      <Trees />
      <Buildings />
      <CarController />
      <CameraRig />
    </Canvas>
  )
}
