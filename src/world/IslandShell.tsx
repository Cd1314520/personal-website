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
import { LANDMARKS } from '../config/landmarks.ts'
import { SEASON_IDS, SEASONS, TIME_IDS, TIMES } from '../config/sky.ts'
import { content, entriesIn, entryDates } from '../content/index.ts'
import { useOS } from '../store.ts'
import { car, hop, ISLAND_HALF, parkAt, STOPS, type Dir } from './car.ts'
import { useSky } from './skyStore.ts'
import { initSound, setAmbience, setSound, useSound } from './sound.ts'
import { openLandmark, useWorld } from './worldStore.ts'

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
      // Arrow keys inside a form control (e.g. the season radios) belong to that control.
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return
      const w = useWorld.getState()
      if (w.transition) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') w.finish()
        return
      }
      const dir = KEYMAP[e.code]
      if (dir) {
        e.preventDefault()
        if (!e.repeat) hop(dir)
      } else if (e.code === 'KeyH' && !e.repeat) {
        w.honk()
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
function Minimap({ active, ground }: { active: boolean; ground: string }) {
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
          fill={ground}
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
        {LANDMARKS.map((l) => {
          const [x, y] = map(l.position[0], l.position[1])
          return <polygon key={l.id} points={`${x},${y - 5} ${x + 4},${y + 3} ${x - 4},${y + 3}`} fill="#3A2213" />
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

/** HUD button + popover: season and time of day, each automatic or picked (remembered). */
function SkyControl() {
  const { pick, auto, sky, setPick } = useSky((s) => s)
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('pointerdown', onDown)
    return () => window.removeEventListener('pointerdown', onDown)
  }, [open])

  const night = sky?.time === 'night'
  const isAuto = pick.season === 'auto' && pick.time === 'auto'
  return (
    <div
      className="sky-ctl"
      ref={root}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation()
          setOpen(false)
          button.current?.focus()
        }
      }}
    >
      <button
        ref={button}
        type="button"
        className="sky-btn"
        aria-expanded={open}
        aria-controls="sky-panel"
        onClick={() => setOpen((o) => !o)}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {night ? (
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
          ) : (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </>
          )}
        </svg>
        <span className="sr-only">Season and time: </span>
        {sky ? `${SEASONS[sky.season].label} · ${TIMES[sky.time].label}` : 'Season'}
        {sky && isAuto && <span className="sky-badge"> Auto</span>}
      </button>
      {open && (
        <div id="sky-panel" className="hud-card sky-panel">
          <fieldset>
            <legend>Season</legend>
            <div className="sky-chips">
              {(['auto', ...SEASON_IDS] as const).map((id) => (
                <label key={id} className="sky-chip">
                  <input
                    type="radio"
                    name="sky-season"
                    checked={pick.season === id}
                    onChange={() => setPick({ season: id })}
                  />
                  <span>{id === 'auto' ? `Auto (${auto ? SEASONS[auto.season].label : '…'})` : SEASONS[id].label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Time</legend>
            <div className="sky-chips">
              {(['auto', ...TIME_IDS] as const).map((id) => (
                <label key={id} className="sky-chip">
                  <input
                    type="radio"
                    name="sky-time"
                    checked={pick.time === id}
                    onChange={() => setPick({ time: id })}
                  />
                  <span>{id === 'auto' ? `Auto (${auto ? TIMES[auto.time].label : '…'})` : TIMES[id].label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className="sky-note">Auto follows your date and local time. Your pick is remembered on this device.</p>
        </div>
      )}
    </div>
  )
}

/** Sound on/off (off by default, remembered). */
function SoundToggle() {
  const on = useSound((s) => s.on)
  return (
    <button
      type="button"
      className="hud-icon-btn"
      aria-pressed={on}
      aria-label="Sound"
      title={on ? 'Sound on' : 'Sound off'}
      onClick={() => setSound(!on)}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        {on ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /> : <path d="M22 9l-6 6M16 9l6 6" />}
      </svg>
    </button>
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
  const sky = useSky((s) => s.sky)
  const soundOn = useSound((s) => s.on)
  const { profile } = content
  useIslandKeys(active)

  useEffect(() => {
    if (!hasWebGL()) return useOS.getState().disableIsland()
    // Client-only mount: the server can't know about WebGL, so the scene appears after hydration.
    // oxlint-disable-next-line react/set-state-in-effect
    setMounted(true)
  }, [])

  // Season and time: read the saved pick and the clock, then re-check every minute.
  useEffect(() => {
    useSky.getState().init()
    initSound()
    const id = setInterval(() => useSky.getState().tick(), 60_000)
    return () => clearInterval(id)
  }, [])

  // Ambience only while the island is on screen and the tab is visible.
  useEffect(() => {
    const update = () => setAmbience(active && soundOn && !document.hidden ? sky : null)
    update()
    document.addEventListener('visibilitychange', update)
    return () => {
      document.removeEventListener('visibilitychange', update)
      setAmbience(null)
    }
  }, [active, soundOn, sky])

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
    <div
      className={`island${sky?.time === 'night' ? ' is-night' : ''}`}
      hidden={!active}
      style={
        sky
          ? ({
              '--sky-now': sky.time === 'night' ? SEASONS[sky.season].skyNight : SEASONS[sky.season].sky,
            } as CSSProperties)
          : undefined
      }
    >
      <header className="hud-top">
        <div className="hud-card hud-title">
          <h1>Chris&apos;s Workshop Island</h1>
          <p>
            {profile.name} ({profile.preferredName}) · EE @ University of Houston
          </p>
        </div>
        <div className="hud-actions">
          <SkyControl />
          <SoundToggle />
          <a href="/os" className="hud-skip" onClick={skip}>
            Skip to classic site →
          </a>
        </div>
      </header>

      <main className="island-main">
        <div className={`island-stage${ready ? ' is-ready' : ''}`}>
          {!ready && (
            <div className="island-loading" role="status">
              <span className="loading-hop" aria-hidden="true">
                <span className="loading-car" />
                <span className="loading-pad" />
              </span>
              <span>Building the island…</span>
            </div>
          )}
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
              <br />H · honk
            </p>
          </div>
          {focused ? <PromptCard b={focused} /> : <p className="hud-card hud-tap">Tap a building to go inside</p>}
          <Minimap active={active && mounted} ground={sky ? SEASONS[sky.season].top : '#F8D2A6'} />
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
            {LANDMARKS.map((l) => (
              <li key={l.id}>
                <a
                  href={`/projects/${l.entry}`}
                  onClick={(e) => {
                    e.preventDefault()
                    openLandmark(l.id)
                  }}
                >
                  {l.label}: {l.tagline}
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
