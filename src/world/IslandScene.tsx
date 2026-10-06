// The WebGL island. Lazy-loaded so ChrisOS routes never download three.js.
import { Html, PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Vector3, type Group, type Mesh } from 'three'
import { BUILDINGS, type BuildingId } from '../config/buildings.ts'
import { LANDMARKS } from '../config/landmarks.ts'
import { content } from '../content/index.ts'
import { car, carEvents, currentBuilding, hopTo, RADIUS, setReducedMotion, stepCar, STOPS } from './car.ts'
import { Atmosphere, NightSky, Weather } from './AtmosphereFx.tsx'
import { BuildingMesh, Car, Decor, Ground, Lamps, Podium, Snowfall, Trees } from './models.tsx'
import { occluder, setOpacity } from './occlusion.ts'
import { play } from './sound.ts'
import { C, mat, MODEL_HEIGHT } from './palette.ts'
import { openLandmark, PUSH_FULL_S, PUSH_SHORT_S, useWorld } from './worldStore.ts'

// Camera offset from the car. Narrow screens pull back so all buildings still fit across.
const FOLLOW = new Vector3(40, 46, 40)
const zoomFor = (aspect: number) => Math.min(Math.max(1.3 / aspect, 1), 3)
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

function CameraRig() {
  const camera = useThree((s) => s.camera)
  const aspect = useThree((s) => s.viewport.aspect)
  const look = useRef(new Vector3(car.x, 0, car.z))
  const push = useRef<{ start: number; from: Vector3; fromLook: Vector3 } | null>(null)
  const reduced = useMemo(() => reducedMotion(), [])
  const tmp = useMemo(() => ({ pos: new Vector3(), target: new Vector3() }), [])
  const placed = useRef(false)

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

    const target = tmp.target.set(car.x, 0, car.z)
    const desired = tmp.pos.copy(FOLLOW).multiplyScalar(zoomFor(aspect)).add(target)
    // First frame: start in place instead of panning in from the default camera position.
    const k = reduced || !placed.current ? 1 : 1 - Math.exp(-dt * 3.5)
    placed.current = true
    camera.position.lerp(desired, k)
    look.current.lerp(target, k)
    camera.lookAt(look.current)
  })
  return null
}

function CarController() {
  const ref = useRef<Group>(null)
  const honkedAt = useWorld((s) => s.honkedAt)
  const honking = useWorld((s) => s.honking)
  const reduced = useMemo(() => reducedMotion(), [])
  useEffect(() => {
    setReducedMotion(reduced)
    carEvents.hop = () => play('hop')
    carEvents.land = () => play('land')
    return () => {
      carEvents.hop = carEvents.land = undefined
    }
  }, [reduced])
  useFrame((_, dt) => {
    const w = useWorld.getState()
    if (!w.transition) {
      const enter = stepCar(Math.min(dt, 0.05))
      if (enter) w.enter(enter)
    }
    const g = ref.current
    if (g) {
      g.position.set(car.x, car.y, car.z)
      g.rotation.y = car.heading
      // Honk: a quick squash and stretch.
      const t = (performance.now() - w.honkedAt) / 1000
      const k = !reduced && t < 0.6 ? Math.sin(t * Math.PI * 5) * (0.6 - t) * 0.35 : 0
      g.scale.set(1 + k * 0.5, 1 - k, 1 + k * 0.5)
    }
    w.setNear(w.transition ? null : (currentBuilding()?.id ?? null))
  })
  return (
    <group
      onClick={(e) => {
        e.stopPropagation()
        useWorld.getState().honk()
      }}
      onPointerOver={pointer(true)}
      onPointerOut={pointer(false)}
    >
      <Car ref={ref}>
        {honking && (
          <Html position={[0, 3.2, 0]} center zIndexRange={[2, 1]}>
            <span key={honkedAt} className="honk-bubble" aria-hidden="true">
              Beep beep!
            </span>
          </Html>
        )}
      </Car>
    </group>
  )
}

const pointer = (on: boolean) => () => (document.body.style.cursor = on ? 'pointer' : '')

/** The spots the car hops between: a tile per building door (in its color) plus the center. */
function Pads() {
  const ring = useRef<Mesh>(null)
  useFrame(() => {
    const s = STOPS[car.stop]
    ring.current?.position.set(s.x, 0.12, s.z)
  })
  return (
    <group>
      {STOPS.map((s, i) => (
        <group
          key={i}
          position={[s.x, 0, s.z]}
          onClick={(e) => {
            e.stopPropagation()
            if (!useWorld.getState().transition) hopTo(i)
          }}
          onPointerOver={pointer(true)}
          onPointerOut={pointer(false)}
        >
          <mesh position={[0, 0.05, 0]} material={mat(C.sideR)} receiveShadow>
            <boxGeometry args={[4.6, 0.1, 4.6]} />
          </mesh>
          <mesh position={[0, 0.1, 0]} material={mat(s.building?.color ?? C.dash)} receiveShadow>
            <boxGeometry args={[3.8, 0.12, 3.8]} />
          </mesh>
        </group>
      ))}
      <mesh ref={ring} rotation-x={-Math.PI / 2} material={mat(C.car)}>
        <ringGeometry args={[2.5, 3.1, 4, 1, Math.PI / 4]} />
      </mesh>
    </group>
  )
}

function Buildings() {
  const near = useWorld((s) => s.near)
  const visit = useWorld((s) => s.visit)
  // Scaffolding = a project still in progress in that building (generated from content).
  const active = useMemo(
    () =>
      new Set(content.entries.filter((e) => e.kind === 'project' && e.status === 'active').flatMap((e) => e.buildings)),
    [],
  )
  // A building between the camera and the car fades to see-through (and back).
  const groups = useRef(new Map<BuildingId, Group>())
  const opacity = useRef(new Map<BuildingId, number>())
  const reduced = useMemo(() => reducedMotion(), [])
  useFrame((state, dt) => {
    const cam = state.camera.position
    const hide = useWorld.getState().transition ? null : occluder(car.x, car.y + 1, car.z, cam.x, cam.y, cam.z)
    for (const b of BUILDINGS) {
      const cur = opacity.current.get(b.id) ?? 1
      const target = hide === b.id ? 0.3 : 1
      if (cur === 1 && target === 1) continue
      const step = reduced ? 1 : dt * 3
      const next = Math.abs(target - cur) <= step ? target : cur + Math.sign(target - cur) * step
      opacity.current.set(b.id, next)
      const g = groups.current.get(b.id)
      if (g) setOpacity(g, next)
    }
  })

  return BUILDINGS.map((b) => (
    // Click a building (or its name tag) to hop to its door and go inside.
    <group
      key={b.id}
      ref={(g) => void (g ? groups.current.set(b.id, g) : groups.current.delete(b.id))}
      onClick={(e) => {
        e.stopPropagation()
        visit(b.id)
      }}
      onPointerOver={pointer(true)}
      onPointerOut={pointer(false)}
    >
      <BuildingMesh b={b} active={active.has(b.id)}>
        <Html position={[0, MODEL_HEIGHT[b.model] + 1.5, 0]} center zIndexRange={[1, 0]}>
          <span className={`bld-label${near === b.id ? ' is-focused' : ''}`} onClick={() => visit(b.id)}>
            {b.label}
          </span>
        </Html>
      </BuildingMesh>
    </group>
  ))
}

/** Landmarks (the hackathon podium): click to open their entry in ChrisOS. */
function Landmarks() {
  return LANDMARKS.map((l) => (
    <group
      key={l.id}
      position={[l.position[0], 0, l.position[1]]}
      onClick={(e) => {
        e.stopPropagation()
        openLandmark(l.id)
      }}
      onPointerOver={pointer(true)}
      onPointerOut={pointer(false)}
    >
      <Podium accent={l.color} />
      <Html position={[0, 5, 0]} center zIndexRange={[1, 0]}>
        <span className="bld-label" onClick={() => openLandmark(l.id)}>
          {l.label}
        </span>
      </Html>
    </group>
  ))
}

// Weather particles per device: fewer on phones and when the GPU struggles, none with reduced motion.
const PARTICLES = { high: 240, low: 90 }

export default function IslandScene({ active, onReady }: { active: boolean; onReady: () => void }) {
  const [dpr, setDpr] = useState(1.5)
  const [particles, setParticles] = useState(() =>
    reducedMotion() ? 0 : window.matchMedia('(pointer: coarse)').matches ? PARTICLES.low : PARTICLES.high,
  )
  const lessParticles = () => setParticles((n) => Math.min(n, PARTICLES.low))
  return (
    <Canvas
      className="island-gl"
      frameloop={active ? 'always' : 'never'}
      dpr={[1, dpr]}
      shadows
      flat
      camera={{ fov: 34, near: 1, far: 400, position: [car.x + FOLLOW.x, FOLLOW.y, car.z + FOLLOW.z] }}
      aria-hidden="true"
      onCreated={({ gl, scene, camera }) => {
        // Compile shaders up front, then reveal the canvas (it fades in over the sky color).
        gl.compile(scene, camera)
        requestAnimationFrame(onReady)
      }}
    >
      <PerformanceMonitor
        onDecline={() => {
          setDpr(1)
          lessParticles()
        }}
        onIncline={() => setDpr(2)}
      />
      <Atmosphere />
      <NightSky />
      <Ground />
      <Decor />
      <Trees />
      <Lamps />
      <Snowfall />
      <Weather budget={particles} />
      <Pads />
      <Buildings />
      <Landmarks />
      <CarController />
      <CameraRig />
    </Canvas>
  )
}
