// Island HUD + lazy WebGL scene + the enter transition. The HUD is plain HTML, so it prerenders and
// "Skip to classic site" is there at first paint, before three.js loads.
import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { BUILDINGS, type Building, type BuildingId } from '../config/buildings.ts'
import { content, entriesIn, entryDates } from '../content/index.ts'
import { useOS } from '../store.ts'
import { car, hop, ISLAND_HALF, parkAt, STOPS, type Dir } from './car.ts'
import { useWorld } from './worldStore.ts'

const IslandScene = lazy(() => import('./IslandScene.tsx'))

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/** Any WebGL/runtime failure in the scene sends the visitor to ChrisOS instead of a blank screen. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    useOS.getState().disableIsland()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

const KEYMAP: Record<string, Dir> = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
}

function useIslandKeys(active: boolean) {
  useEffect(() => {
    if (!active) return
    const isControl = (t: EventTarget | null) =>
      t instanceof HTMLElement && !!t.closest('button, a, input, textarea, select')
    const onDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const w = useWorld.getState()
      if (w.transition) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') w.finish()
        return
      }
      const dir = KEYMAP[e.code]
      if (dir) {
        e.preventDefault()
        if (!e.repeat) hop(dir)
      } else if (e.code === 'KeyE' || (e.key === 'Enter' && !isControl(e.target))) {
        // Keyboard way in, for people who can't click the building.
        if (w.near) w.enter(w.near)
      }
    }
    window.addEventListener('keydown', onDown)
    return () => window.removeEventListener('keydown', onDown)
  }, [active])
}

function newestTitle(id: BuildingId) {
  const start = (e: ReturnType<typeof entriesIn>[number]) => (e.kind === 'project' ? (e.date ?? '') : e.start)
  const [newest] = [...entriesIn(id)].sort((a, b) => start(b).localeCompare(start(a)))
  return newest
}

function PromptCard({ b }: { b: Building }) {
  const { enter } = useWorld.getState()
  const items = entriesIn(b.id)
  const newest = newestTitle(b.id)
  return (
    <section className="hud-card hud-dark hud-prompt" aria-label={`${b.label}`}>
      <p className="hud-eyebrow">{b.label}</p>
      <h2 className="hud-prompt-title">{b.tagline}</h2>
      <p className="hud-prompt-meta">
        {items.length} item{items.length === 1 ? '' : 's'}
        {newest && (
          <>
            {' '}
            · newest: <strong>{newest.title}</strong> ({entryDates(newest)})
          </>
        )}
      </p>
      <button type="button" className="hud-enter" onClick={() => enter(b.id)}>
        Go inside →
      </button>
      <p className="hud-prompt-hint">or click the building · Enter</p>
    </section>
  )
}

// Minimap is rotated to match the camera, which looks from +x,+z.
const S = 44 / (ISLAND_HALF * Math.SQRT2)
const map = (x: number, z: number) => [50 + (x - z) * S, 50 + (x + z) * S] as const

/** Car dot is updated outside React, every frame. */
function Minimap({ active }: { active: boolean }) {
  const dot = useRef<SVGCircleElement>(null)
  useEffect(() => {
    if (!active) return
    let raf = 0
    const tick = () => {
      const [mx, my] = map(car.x, car.z)
      dot.current?.setAttribute('cx', mx.toFixed(1))
      dot.current?.setAttribute('cy', my.toFixed(1))
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [active])
  const corner = (x: number, z: number) => map(x, z).join(',')
  const H = ISLAND_HALF
  return (
    <div className="hud-card hud-minimap" aria-hidden="true">
      <svg viewBox="0 0 100 100" width="104" height="104">
        <polygon
          points={[corner(-H, -H), corner(H, -H), corner(H, H), corner(-H, H)].join(' ')}
          fill="#F8D2A6"
          stroke="#C97F45"
          strokeWidth="2"
        />
        <line
          x1={map(-H, 0)[0]}
          y1={map(-H, 0)[1]}
          x2={map(H, 0)[0]}
          y2={map(H, 0)[1]}
          stroke="#ECBB8C"
          strokeWidth="5"
        />
        <line
          x1={map(0, -H)[0]}
          y1={map(0, -H)[1]}
          x2={map(0, H)[0]}
          y2={map(0, H)[1]}
          stroke="#ECBB8C"
          strokeWidth="5"
        />
        {BUILDINGS.map((b) => {
          const [x, y] = map(b.position[0], b.position[1])
          return <rect key={b.id} x={x - 4} y={y - 4} width="8" height="8" fill="#C97F45" />
        })}
        {STOPS.map((s, i) => {
          const [x, y] = map(s.x, s.z)
          return <circle key={i} cx={x} cy={y} r="1.6" fill="#FFF3E2" />
        })}
        <circle
          ref={dot}
          r="4.5"
          fill="#2D5BD8"
          stroke="#FFF3E2"
          strokeWidth="1.5"
          cx={map(car.x, car.z)[0]}
          cy={map(car.x, car.z)[1]}
        />
      </svg>
    </div>
  )
}

function BootScreen() {
  const t = useWorld((s) => s.transition)
  const finish = useWorld((s) => s.finish)
  const ms = t?.reduced ? 250 : t?.short ? 350 : 950
  useEffect(() => {
    if (t?.phase !== 'boot') return
    const id = setTimeout(finish, ms)
    return () => clearTimeout(id)
  }, [t?.phase, ms, finish])
  if (!t) return null
  const label = BUILDINGS.find((b) => b.id === t.building)!.label
  return (
    // Click anywhere to skip the animation.
    <div className="boot-layer" onPointerDown={finish}>
      {t.phase === 'boot' && (
        <div className={`boot${t.reduced ? ' boot-fade' : ''}`} style={{ '--boot-ms': `${ms}ms` } as CSSProperties}>
          <div className="boot-screen" role="status">
            <span className="boot-logo">◆ ChrisOS</span>
            <span className="boot-text">Opening {label}…</span>
            <span className="boot-bar">
              <span />
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

export function IslandShell({ active }: { active: boolean }) {
  const [mounted, setMounted] = useState(false)
  const [ready, setReady] = useState(false)
  const near = useWorld((s) => s.near)
  const lastBuilding = useOS((s) => s.lastBuilding)
  const { profile } = content
  useIslandKeys(active)

  useEffect(() => {
    if (!hasWebGL()) return useOS.getState().disableIsland()
    // Client-only mount: the server can't know about WebGL, so the scene appears after hydration.
    // oxlint-disable-next-line react/set-state-in-effect
    setMounted(true)
  }, [])

  // Coming back out of ChrisOS: park in front of the building we left.
  useEffect(() => {
    if (!active || !lastBuilding) return
    parkAt(lastBuilding)
  }, [active, lastBuilding])

  const skip = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    useOS.getState().enterOS([])
  }
  const focused = BUILDINGS.find((b) => b.id === near)

  return (
    <div className="island" hidden={!active}>
      <header className="hud-top">
        <div className="hud-card hud-title">
          <h1>Chris&apos;s Workshop Island</h1>
          <p>
            {profile.name} ({profile.preferredName}) · EE @ University of Houston
          </p>
        </div>
        <div className="hud-actions">
          <a href="/os" className="hud-skip" onClick={skip}>
            Skip to classic site →
          </a>
        </div>
      </header>

      <main className="island-main">
        <div className={`island-stage${ready ? ' is-ready' : ''}`}>
          {!ready && <p className="island-loading">Loading the island…</p>}
          {mounted && (
            <SceneBoundary>
              <Suspense fallback={null}>
                <IslandScene active={active} onReady={() => setReady(true)} />
              </Suspense>
            </SceneBoundary>
          )}
        </div>

        <div className="hud-bottom">
          <div className="hud-card hud-keys">
            <div className="hud-keycaps" aria-hidden="true">
              <span />
              <kbd>W</kbd>
              <span />
              <kbd>A</kbd>
              <kbd>S</kbd>
              <kbd>D</kbd>
            </div>
            <p>
              Hop between spots
              <br />
              Click a building to go in
            </p>
          </div>
          {focused ? <PromptCard b={focused} /> : <p className="hud-card hud-tap">Tap a building to go inside</p>}
          <Minimap active={active && mounted} />
        </div>

        <nav aria-label="Buildings" className="sr-only">
          <ul>
            {BUILDINGS.map((b) => (
              <li key={b.id}>
                <a
                  href={`/os/${b.id}`}
                  onClick={(e) => {
                    e.preventDefault()
                    useWorld.getState().visit(b.id)
                  }}
                >
                  {b.label}: {b.tagline}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </main>

      <BootScreen />
    </div>
  )
}
