// Procedural low-poly models in the island palette (see REDESIGN_PLAN §4). No external assets.
import { useFrame } from '@react-three/fiber'
import { forwardRef, useMemo, useRef, type ReactNode } from 'react'
import {
  BoxGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  Object3D,
  Shape,
  type Group,
  type InstancedMesh,
  type Material,
} from 'three'
import type { Building } from '../config/buildings.ts'
import { atmo } from './atmosphere.ts'
import { ISLAND_HALF } from './car.ts'
import { FLOWERS, GRASS, LAMPS, TREES } from './layout.ts'
import { C, mat, MODEL_HEIGHT, SEASONAL } from './palette.ts'

type V3 = [number, number, number]

/** Box sitting on y=0 at its base unless `y` is given (bottom of the box). */
function Block({
  size,
  at = [0, 0, 0],
  color,
  m,
  cast = true,
}: {
  size: V3
  at?: V3
  color?: string
  m?: Material
  cast?: boolean
}) {
  return (
    <mesh position={[at[0], at[1] + size[1] / 2, at[2]]} material={m ?? mat(color!)} castShadow={cast} receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  )
}

/** Window or door pane: dark glass by day, lit at night. */
const Win = ({ size, at }: { size: V3; at: V3 }) => <Block size={size} at={at} m={SEASONAL.window} cast={false} />

function Cyl({
  r,
  h,
  at,
  color,
  seg = 8,
  rTop = r,
}: {
  r: number
  h: number
  at: V3
  color: string
  seg?: number
  rTop?: number
}) {
  return (
    <mesh position={[at[0], at[1] + h / 2, at[2]]} material={mat(color)} castShadow>
      <cylinderGeometry args={[rTop, r, h, seg]} />
    </mesh>
  )
}

/** Everything that only exists in winter; grown and shrunk by `atmo.snow`. */
const snowy = new Set<Object3D>()

/** Snow cap: give it a geometry child. Starts hidden; the Snowfall component scales it in. */
function Snow({ at, scale = [1, 1, 1], children }: { at: V3; scale?: V3; children: ReactNode }) {
  return (
    <mesh
      position={at}
      material={SEASONAL.snow}
      receiveShadow
      visible={false}
      ref={(m) => {
        if (!m) return
        m.userData.scale = scale
        m.visible = atmo.snow > 0.01
        m.scale.set(scale[0] * atmo.snow, scale[1] * atmo.snow, scale[2] * atmo.snow)
        snowy.add(m)
        return () => void snowy.delete(m)
      }}
    >
      {children}
    </mesh>
  )
}

const SnowSlab = ({ size, at }: { size: V3; at: V3 }) => (
  <Snow at={[at[0], at[1] + size[1] / 2, at[2]]}>
    <boxGeometry args={size} />
  </Snow>
)

/** Scales every snow cap with the season blend (one loop instead of a useFrame per cap). */
export function Snowfall() {
  const last = useRef(-1)
  useFrame(() => {
    if (atmo.snow === last.current) return
    last.current = atmo.snow
    for (const o of snowy) {
      const [x, y, z] = o.userData.scale as V3
      o.visible = atmo.snow > 0.01
      o.scale.set(x * atmo.snow, y * atmo.snow, z * atmo.snow)
    }
  })
  return null
}

export function Ground() {
  const H = ISLAND_HALF
  const dashes = useMemo(() => {
    const out: number[] = []
    for (let d = -H + 4; d <= H - 4; d += 4) if (Math.abs(d) > 4) out.push(d)
    return out
  }, [H])
  return (
    <group>
      {/* Island slab: top (follows the season), then the two visible cliff faces in different tones. */}
      <mesh position={[0, -2.5, 0]} receiveShadow>
        <boxGeometry args={[H * 2, 5, H * 2]} />
        <meshLambertMaterial attach="material-0" color={C.sideR} flatShading />
        <meshLambertMaterial attach="material-1" color={C.sideR} flatShading />
        <primitive object={SEASONAL.top} attach="material-2" />
        <meshLambertMaterial attach="material-3" color={C.sideR} flatShading />
        <meshLambertMaterial attach="material-4" color={C.sideL} flatShading />
        <meshLambertMaterial attach="material-5" color={C.sideL} flatShading />
      </mesh>
      {/* Cross roads with center dashes. */}
      <mesh position={[0, 0.02, 0]} rotation-x={-Math.PI / 2} material={SEASONAL.road} receiveShadow>
        <planeGeometry args={[H * 2, 6]} />
      </mesh>
      <mesh position={[0, 0.021, 0]} rotation-x={-Math.PI / 2} material={SEASONAL.road} receiveShadow>
        <planeGeometry args={[6, H * 2]} />
      </mesh>
      {dashes.map((d) => (
        <group key={d}>
          <mesh position={[d, 0.03, 0]} rotation-x={-Math.PI / 2} material={mat(C.dash)}>
            <planeGeometry args={[1.8, 0.25]} />
          </mesh>
          <mesh position={[0, 0.03, d]} rotation-x={-Math.PI / 2} material={mat(C.dash)}>
            <planeGeometry args={[0.25, 1.8]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function Trees() {
  return (
    <group>
      {TREES.map(([x, z, s], i) => (
        <group key={`${x},${z}`} position={[x, 0, z]} scale={s}>
          <Cyl r={0.35} h={1.2} at={[0, 0, 0]} color={C.brown} seg={5} />
          <mesh position={[0, 3, 0]} material={SEASONAL.trees[i % 3]} castShadow>
            <coneGeometry args={[1.6, 3.8, 6]} />
          </mesh>
          <Snow at={[0, 4.2, 0]}>
            <coneGeometry args={[0.72, 1.55, 6]} />
          </Snow>
        </group>
      ))}
    </group>
  )
}

/** A tuft of 4 grass blades (two-sided triangles), built once. */
function tuftGeometry() {
  const pos: number[] = []
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    const [bx, bz] = [Math.cos(a) * 0.22, Math.sin(a) * 0.22]
    const [px, pz] = [-Math.sin(a) * 0.17, Math.cos(a) * 0.17]
    const h = 0.9 + (i % 2) * 0.35
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, bx * 2.4, h, bz * 2.4)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}

const TUFT = tuftGeometry()
const STEM = new BoxGeometry(0.06, 0.62, 0.06).translate(0, 0.31, 0)

/**
 * Grass tufts and flowers (or fallen leaves in fall). Instanced: one draw call for grass, one for stems
 * and one per flower color. Matrices are only rewritten while the season is changing.
 */
export function Decor() {
  const grass = useRef<InstancedMesh>(null)
  const stems = useRef<InstancedMesh>(null)
  const heads = useRef<(InstancedMesh | null)[]>([])
  const last = useRef('')
  const o = useMemo(() => new Object3D(), [])
  const perSlot = Math.ceil(FLOWERS.length / 4)

  useFrame(() => {
    const key = `${atmo.grassHeight},${atmo.flowerAmount},${atmo.flowerLift}`
    if (key === last.current) return
    last.current = key

    GRASS.forEach(([x, z, rot, s], i) => {
      o.position.set(x, 0, z)
      o.rotation.set(0, rot, 0)
      o.scale.set(s, s * atmo.grassHeight, s)
      o.updateMatrix()
      grass.current?.setMatrixAt(i, o.matrix)
    })
    if (grass.current) grass.current.instanceMatrix.needsUpdate = true

    // Flower i shows if i < amount * count (growing in one by one); lift 1 = on a stem, 0 = lying flat.
    const lift = atmo.flowerLift
    FLOWERS.forEach(([x, z, rot], i) => {
      const show = Math.min(Math.max(atmo.flowerAmount * FLOWERS.length - i, 0), 1)
      o.position.set(x, 0, z)
      o.rotation.set(0, rot, 0)
      o.scale.set(show, show * lift, show)
      o.updateMatrix()
      stems.current?.setMatrixAt(i, o.matrix)
      o.position.y = 0.08 + 0.62 * lift
      o.scale.set(show * (1.3 - 0.3 * lift), show * (0.35 + 0.35 * lift), show * (1.3 - 0.3 * lift))
      o.updateMatrix()
      heads.current[i % 4]?.setMatrixAt(Math.floor(i / 4), o.matrix)
    })
    if (stems.current) stems.current.instanceMatrix.needsUpdate = true
    for (const h of heads.current) if (h) h.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      <instancedMesh ref={grass} args={[TUFT, SEASONAL.grass, GRASS.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={stems} args={[STEM, SEASONAL.grass, FLOWERS.length]} frustumCulled={false} />
      {SEASONAL.flowers.map((m, slot) => (
        <instancedMesh
          key={slot}
          ref={(h) => void (heads.current[slot] = h)}
          args={[undefined, m, perSlot]}
          frustumCulled={false}
        >
          <octahedronGeometry args={[0.42, 0]} />
        </instancedMesh>
      ))}
    </group>
  )
}

/** Street lamps by each building's spot; their light pools are decals, not real lights. */
export function Lamps() {
  return (
    <group>
      {LAMPS.map(([x, z]) => (
        <group key={`${x},${z}`} position={[x, 0, z]}>
          <Cyl r={0.13} h={3.4} at={[0, 0, 0]} color={C.ink} seg={5} />
          <Block size={[0.8, 0.5, 0.8]} at={[0, 3.4, 0]} m={SEASONAL.lamp} />
          <Block size={[1, 0.15, 1]} at={[0, 3.9, 0]} color={C.ink} />
          <Snow at={[0, 4.12, 0]}>
            <boxGeometry args={[1, 0.15, 1]} />
          </Snow>
          <mesh position={[0, 0.06, 0]} rotation-x={-Math.PI / 2} material={SEASONAL.pool}>
            <circleGeometry args={[3, 20]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Each model faces +x/+z (toward the camera); `accent` is the building's ChrisOS folder color. */
function Model({ b }: { b: Building }) {
  const accent = b.color
  switch (b.model) {
    case 'lab':
      return (
        <group>
          <Block size={[10, 5, 10]} color={C.wall} />
          <Block size={[10.4, 0.6, 10.4]} at={[0, 5, 0]} color={accent} />
          <SnowSlab size={[10.2, 0.35, 10.2]} at={[0, 5.6, 0]} />
          <Win size={[2.4, 3, 0.3]} at={[0, 0, 5.05]} />
          {[-3.2, 3.2].map((x) => (
            <Win key={x} size={[1.4, 1.4, 0.15]} at={[x, 1.8, 5.02]} />
          ))}
          {[-2.8, 0, 2.8].map((z) => (
            <Win key={z} size={[0.15, 1.4, 1.4]} at={[5.02, 1.8, z]} />
          ))}
          {/* Robot arm on the roof. */}
          <Cyl r={1.2} h={0.8} at={[1.5, 5.6, 0]} color={C.ink} />
          <group position={[1.5, 6.4, 0]} rotation-z={0.5}>
            <Block size={[0.7, 4, 0.7]} at={[0, 0, 0]} color={C.ink} />
            <group position={[0, 4, 0]} rotation-z={-1.7}>
              <Block size={[0.6, 3.4, 0.6]} at={[0, 0, 0]} color={C.ink} />
              <Block size={[1.4, 0.5, 1]} at={[0, 3.4, 0]} color={accent} />
            </group>
          </group>
        </group>
      )
    case 'workshop':
      return (
        <group>
          <Block size={[9, 4, 8]} color={C.wall} />
          <Block size={[4, 2.5, 4]} at={[-2, 4, -1.5]} color={C.wall} />
          <Block size={[9.4, 0.5, 8.4]} at={[0, 4, 0]} color={accent} />
          <SnowSlab size={[9.2, 0.3, 8.2]} at={[0, 4.5, 0]} />
          <SnowSlab size={[4.1, 0.3, 4.1]} at={[-2, 6.5, -1.5]} />
          <Win size={[1.2, 1, 0.15]} at={[-2, 5, 0.52]} />
          <Cyl r={0.7} h={4} at={[2.8, 4.5, -2]} color={C.brown} seg={6} />
          {/* A chip on the roof with pins. */}
          <Block size={[2.6, 0.4, 2.6]} at={[2, 4.5, 1.8]} color={C.ink} />
          {[-0.8, 0, 0.8].map((o) => (
            <Block key={o} size={[0.25, 0.2, 3.4]} at={[2 + o, 4.5, 1.8]} color={C.dash} />
          ))}
          <Win size={[2.2, 2.8, 0.3]} at={[0, 0, 4.05]} />
          {[-3, 3].map((x) => (
            <Win key={x} size={[1.3, 1.2, 0.15]} at={[x, 1.6, 4.02]} />
          ))}
          {[-2, 2].map((z) => (
            <Win key={z} size={[0.15, 1.2, 1.3]} at={[4.52, 1.6, z]} />
          ))}
        </group>
      )
    case 'tower':
      return (
        <group>
          <Block size={[8, 13, 8]} color={C.wall} />
          <Block size={[8.4, 0.6, 8.4]} at={[0, 13, 0]} color={accent} />
          <SnowSlab size={[8.2, 0.35, 8.2]} at={[0, 13.6, 0]} />
          {[2.5, 5.5, 8.5, 11].flatMap((y) =>
            [-2.4, 0, 2.4].map((o) => (
              <group key={`${y},${o}`}>
                <Win size={[1.2, 1.4, 0.15]} at={[o, y, 4.02]} />
                <Win size={[0.15, 1.4, 1.2]} at={[4.02, y, o]} />
              </group>
            )),
          )}
          <Win size={[2, 2.6, 0.3]} at={[0, 0, 4.05]} />
          <Cyl r={0.15} h={4} at={[0, 13.6, 0]} color={C.ink} seg={5} />
          <mesh position={[0, 18, 0]} material={mat(C.car)} castShadow>
            <icosahedronGeometry args={[0.7, 0]} />
          </mesh>
        </group>
      )
    case 'dome':
      return (
        <group>
          <Block size={[10, 4, 10]} color={C.wall} />
          <Block size={[10.4, 0.5, 10.4]} at={[0, 4, 0]} color={accent} />
          <SnowSlab size={[10.2, 0.3, 10.2]} at={[0, 4.5, 0]} />
          <mesh position={[0, 4.5, 0]} material={mat(C.wall)} castShadow>
            <sphereGeometry args={[3.8, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <Snow at={[0, 4.5, 0]}>
            <sphereGeometry args={[3.9, 10, 3, 0, Math.PI * 2, 0, 0.75]} />
          </Snow>
          <group position={[0, 7.2, 0]} rotation={[0, Math.PI / 4, 0.6]}>
            <Cyl r={0.45} h={3} at={[0, 0, 0]} color={C.ink} seg={6} />
          </group>
          <Win size={[2.4, 3, 0.3]} at={[0, 0, 5.05]} />
          {[-3.2, 3.2].map((x) => (
            <Win key={x} size={[1.4, 1.2, 0.15]} at={[x, 1.5, 5.02]} />
          ))}
          {[-2.8, 2.8].map((z) => (
            <Win key={z} size={[0.15, 1.2, 1.4]} at={[5.02, 1.5, z]} />
          ))}
        </group>
      )
    case 'hall':
      return (
        <group>
          <Block size={[9, 0.6, 9]} m={SEASONAL.road} />
          <Block size={[7, 4.5, 6]} at={[-0.5, 0.6, -0.5]} color={C.wall} />
          <Win size={[1.8, 3, 0.15]} at={[-0.5, 0.6, 2.52]} />
          {[-2.2, 0.6].map((z) => (
            <Win key={z} size={[0.15, 1.4, 1.2]} at={[3.02, 2.2, z]} />
          ))}
          {[-2.5, -0.8, 0.8, 2.5].map((o) => (
            <Cyl key={o} r={0.35} h={4.5} at={[o, 0.6, 3.4]} color={C.wall} seg={6} />
          ))}
          <Block size={[7.6, 0.5, 8.4]} at={[0, 5.1, 0.6]} color={accent} />
          {/* Triangular pediment: a 3-sided cylinder lying along z, flattened. */}
          <mesh
            position={[0, 6.35, 0.6]}
            rotation-x={-Math.PI / 2}
            scale={[1, 1, 0.35]}
            material={mat(C.wall)}
            castShadow
          >
            <cylinderGeometry args={[4.39, 4.39, 8.4, 3]} />
          </mesh>
          <group position={[0, 6.45, 0.6]} rotation-x={-Math.PI / 2}>
            <Snow at={[0, 0, 0]} scale={[1, 1, 0.37]}>
              <cylinderGeometry args={[4.5, 4.5, 8.5, 3]} />
            </Snow>
          </group>
        </group>
      )
  }
}

/** Scaffolding + a little crane, shown on buildings with an active project. */
function Scaffold({ height }: { height: number }) {
  const poles = [-3, 0, 3]
  return (
    <group position={[5.6, 0, 0]}>
      {poles.map((z) => (
        <Block key={z} size={[0.15, height, 0.15]} at={[0, 0, z]} color={C.brown} />
      ))}
      {[height * 0.33, height * 0.66, height * 0.98].map((y) => (
        <Block key={y} size={[0.15, 0.15, 6.4]} at={[0, y, 0]} color={C.brown} />
      ))}
      <Block size={[0.4, height + 6, 0.4]} at={[0.8, 0, -4.2]} color={C.ink} />
      <Block size={[7, 0.35, 0.35]} at={[-1.6, height + 5.6, -4.2]} color={C.ink} />
      <Block size={[0.05, 3, 0.05]} at={[-4.6, height + 2.6, -4.2]} color={C.ink} cast={false} />
    </group>
  )
}

export function BuildingMesh({ b, active, children }: { b: Building; active: boolean; children?: ReactNode }) {
  return (
    <group position={[b.position[0], 0, b.position[1]]}>
      <Model b={b} />
      {active && <Scaffold height={MODEL_HEIGHT[b.model] * 0.55} />}
      {children}
    </group>
  )
}

/** Winners' podium: 2nd place (left, in the accent color) holds a trophy. Faces the camera. */
export function Podium({ accent, children }: { accent: string; children?: ReactNode }) {
  const steps: [number, number, string][] = [
    [-2.4, 1.9, accent],
    [0, 2.6, C.wall],
    [2.4, 1.3, C.wall],
  ]
  return (
    <group rotation-y={Math.PI / 4}>
      <Block size={[7.8, 0.4, 3.8]} m={SEASONAL.road} />
      {steps.map(([x, h, color]) => (
        <group key={x}>
          <Block size={[2.4, h, 3]} at={[x, 0.4, 0]} color={color} />
          <SnowSlab size={[2.3, 0.2, 2.9]} at={[x, 0.4 + h, 0]} />
        </group>
      ))}
      {/* Place numbers as stripes on the fronts: 2 | 1 | 3. */}
      {steps.map(([x, h], i) => {
        const n = [2, 1, 3][i]
        return Array.from({ length: n }, (_, k) => (
          <Block
            key={`${x},${k}`}
            size={[0.18, 0.7, 0.05]}
            at={[x + (k - (n - 1) / 2) * 0.36, 0.4 + h - 1.1, 1.52]}
            color={C.ink}
            cast={false}
          />
        ))
      })}
      {/* Trophy on the 2nd-place step. */}
      <group position={[-2.4, 2.3, 0]}>
        <Block size={[0.9, 0.25, 0.9]} color={C.ink} />
        <Cyl r={0.12} h={0.5} at={[0, 0.25, 0]} color="#FFD166" seg={6} />
        <Cyl r={0.25} rTop={0.6} h={0.8} at={[0, 0.75, 0]} color="#FFD166" seg={8} />
      </group>
      {children}
    </group>
  )
}

/** Headlight beam on the road ahead of the car (a trapezoid decal, faded in at night). */
function beamShape() {
  const s = new Shape()
  s.moveTo(1.4, -0.6)
  s.lineTo(9, -3)
  s.lineTo(9, 3)
  s.lineTo(1.4, 0.6)
  return s
}

const BEAM = beamShape()

export const Car = forwardRef<Group, { children?: ReactNode }>(function Car({ children }, ref) {
  const beamRef = useRef<Object3D>(null)
  // The beam stays on the road while the car hops.
  useFrame(() => {
    const b = beamRef.current
    if (b?.parent) b.position.y = 0.06 - b.parent.position.y
  })
  return (
    <group ref={ref}>
      <Block size={[2.6, 0.8, 1.5]} at={[0, 0.35, 0]} color={C.car} />
      <Block size={[1.3, 0.65, 1.3]} at={[-0.25, 1.15, 0]} color={C.glass} />
      {[
        [0.85, 0.75],
        [0.85, -0.75],
        [-0.85, 0.75],
        [-0.85, -0.75],
      ].map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, 0.4, z]} rotation-x={Math.PI / 2} material={mat(C.ink)} castShadow>
          <cylinderGeometry args={[0.4, 0.4, 0.3, 8]} />
        </mesh>
      ))}
      <Block size={[0.15, 0.25, 1.1]} at={[1.32, 0.55, 0]} m={SEASONAL.lamp} cast={false} />
      <mesh ref={beamRef} position={[0, 0.06, 0]} rotation-x={-Math.PI / 2} material={SEASONAL.beam}>
        <shapeGeometry args={[BEAM]} />
      </mesh>
      {children}
    </group>
  )
})
