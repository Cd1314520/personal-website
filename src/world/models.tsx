// Procedural low-poly models in the island palette (see REDESIGN_PLAN §4). No external assets.
import { forwardRef, useMemo, type ReactNode } from 'react'
import type { Group } from 'three'
import type { Building } from '../config/buildings.ts'
import { ISLAND_HALF } from './car.ts'
import { C, mat, MODEL_HEIGHT } from './palette.ts'

type V3 = [number, number, number]

/** Box sitting on y=0 at its base unless `y` is given (bottom of the box). */
function Block({ size, at = [0, 0, 0], color, cast = true }: { size: V3; at?: V3; color: string; cast?: boolean }) {
  return (
    <mesh position={[at[0], at[1] + size[1] / 2, at[2]]} material={mat(color)} castShadow={cast} receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  )
}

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

export function Ground() {
  const H = ISLAND_HALF
  const dashes = useMemo(() => {
    const out: number[] = []
    for (let d = -H + 4; d <= H - 4; d += 4) if (Math.abs(d) > 4) out.push(d)
    return out
  }, [H])
  return (
    <group>
      {/* Island slab: top, then the two visible cliff faces in different tones. */}
      <mesh position={[0, -2.5, 0]} receiveShadow>
        <boxGeometry args={[H * 2, 5, H * 2]} />
        <meshLambertMaterial attach="material-0" color={C.sideR} flatShading />
        <meshLambertMaterial attach="material-1" color={C.sideR} flatShading />
        <meshLambertMaterial attach="material-2" color={C.top} flatShading />
        <meshLambertMaterial attach="material-3" color={C.sideR} flatShading />
        <meshLambertMaterial attach="material-4" color={C.sideL} flatShading />
        <meshLambertMaterial attach="material-5" color={C.sideL} flatShading />
      </mesh>
      {/* Cross roads with center dashes. */}
      <mesh position={[0, 0.02, 0]} rotation-x={-Math.PI / 2} material={mat(C.road)} receiveShadow>
        <planeGeometry args={[H * 2, 6]} />
      </mesh>
      <mesh position={[0, 0.021, 0]} rotation-x={-Math.PI / 2} material={mat(C.road)} receiveShadow>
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

// Hand-placed so trees never land on roads, buildings or hop spots.
const TREES: [number, number, number][] = [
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
  [16, -5, 0.9],
  [-27, -6, 0.8],
  [16, 5, 0.7],
]

export function Trees() {
  return (
    <group>
      {TREES.map(([x, z, s]) => (
        <group key={`${x},${z}`} position={[x, 0, z]} scale={s}>
          <Cyl r={0.35} h={1.2} at={[0, 0, 0]} color={C.brown} seg={5} />
          <mesh position={[0, 3, 0]} material={mat(C.tree)} castShadow>
            <coneGeometry args={[1.6, 3.8, 6]} />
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
          <Block size={[2.4, 3, 0.3]} at={[0, 0, 5.05]} color={C.ink} cast={false} />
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
          <Cyl r={0.7} h={4} at={[2.8, 4.5, -2]} color={C.brown} seg={6} />
          {/* A chip on the roof with pins. */}
          <Block size={[2.6, 0.4, 2.6]} at={[2, 4.5, 1.8]} color={C.ink} />
          {[-0.8, 0, 0.8].map((o) => (
            <Block key={o} size={[0.25, 0.2, 3.4]} at={[2 + o, 4.5, 1.8]} color={C.dash} />
          ))}
          <Block size={[2.2, 2.8, 0.3]} at={[0, 0, 4.05]} color={C.ink} cast={false} />
        </group>
      )
    case 'tower':
      return (
        <group>
          <Block size={[8, 13, 8]} color={C.wall} />
          <Block size={[8.4, 0.6, 8.4]} at={[0, 13, 0]} color={accent} />
          {[2.5, 5.5, 8.5, 11].flatMap((y) =>
            [-2.4, 0, 2.4].map((o) => (
              <group key={`${y},${o}`}>
                <Block size={[1.2, 1.4, 0.15]} at={[o, y, 4.02]} color={C.ink} cast={false} />
                <Block size={[0.15, 1.4, 1.2]} at={[4.02, y, o]} color={C.ink} cast={false} />
              </group>
            )),
          )}
          <Block size={[2, 2.6, 0.3]} at={[0, 0, 4.05]} color={C.ink} cast={false} />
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
          <mesh position={[0, 4.5, 0]} material={mat(C.wall)} castShadow>
            <sphereGeometry args={[3.8, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <group position={[0, 7.2, 0]} rotation={[0, Math.PI / 4, 0.6]}>
            <Cyl r={0.45} h={3} at={[0, 0, 0]} color={C.ink} seg={6} />
          </group>
          <Block size={[2.4, 3, 0.3]} at={[0, 0, 5.05]} color={C.ink} cast={false} />
        </group>
      )
    case 'hall':
      return (
        <group>
          <Block size={[9, 0.6, 9]} color={C.road} />
          <Block size={[7, 4.5, 6]} at={[-0.5, 0.6, -0.5]} color={C.wall} />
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

export const Car = forwardRef<Group>(function Car(_, ref) {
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
      <Block size={[0.15, 0.25, 1.1]} at={[1.32, 0.55, 0]} color={C.dash} cast={false} />
    </group>
  )
})
