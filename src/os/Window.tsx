import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from 'react'
import { useOS, type Win } from '../store.ts'

const MOBILE = '(max-width: 767px)'
const EDGE = 16

export function Window({
  win,
  isTop,
  title,
  width,
  variant = 'paper',
  children,
}: {
  win: Win
  isTop: boolean
  title: string
  width: number
  variant?: 'paper' | 'dark'
  children: ReactNode
}) {
  const { focus, close, move } = useOS.getState()
  const focusRequest = useOS((s) => s.focusRequest)
  const ref = useRef<HTMLElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (focusRequest !== win.id) return
    ref.current?.focus({ preventScroll: true })
    useOS.setState({ focusRequest: null })
  }, [focusRequest, win.id])

  const startDrag = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button') || window.matchMedia(MOBILE).matches) return
    const el = ref.current
    const desk = el?.parentElement
    if (!el || !desk) return
    e.preventDefault()
    el.focus({ preventScroll: true })
    const bar = e.currentTarget
    bar.setPointerCapture(e.pointerId)
    const startX = e.clientX - el.offsetLeft
    const startY = e.clientY - win.y
    // Same bounds as the CSS clamp on `left`: windows stay fully on screen horizontally.
    const maxX = Math.max(desk.clientWidth - el.offsetWidth - EDGE, 0)
    const maxY = desk.clientHeight - 48
    const onMove = (ev: globalThis.PointerEvent) => {
      const x = Math.min(Math.max(ev.clientX - startX, 0), maxX)
      const y = Math.min(Math.max(ev.clientY - startY, 0), maxY)
      move(win.id, x, y)
    }
    const onUp = () => {
      bar.removeEventListener('pointermove', onMove)
      bar.removeEventListener('pointerup', onUp)
      bar.removeEventListener('pointercancel', onUp)
    }
    bar.addEventListener('pointermove', onMove)
    bar.addEventListener('pointerup', onUp)
    bar.addEventListener('pointercancel', onUp)
  }

  return (
    <section
      ref={ref}
      className={`win win-${variant}${isTop ? ' is-top' : ''}`}
      aria-labelledby={titleId}
      tabIndex={-1}
      style={{
        left: `clamp(0px, ${win.x}px, calc(100% - ${width}px - ${EDGE}px))`,
        top: win.y,
        zIndex: win.z,
        width,
        maxHeight: `calc(100% - ${win.y}px - 104px)`,
      }}
      onPointerDown={() => focus(win.id)}
      onFocus={() => focus(win.id)}
    >
      <header className="win-bar" onPointerDown={startDrag}>
        <button type="button" className="win-close" aria-label={`Close ${title}`} onClick={() => close(win.id)}>
          <span className="dot dot-red" aria-hidden="true" />
        </button>
        <span className="dot dot-yellow" aria-hidden="true" />
        <span className="dot dot-green" aria-hidden="true" />
        <h2 id={titleId} className="win-title">
          {title}
        </h2>
        <button type="button" className="win-back" onClick={() => close(win.id)}>
          Close
        </button>
      </header>
      <div className="win-body">{children}</div>
    </section>
  )
}
