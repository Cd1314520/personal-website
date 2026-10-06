import type { MouseEvent, ReactNode } from 'react'
import { routeFor, type WinId } from '../routes.ts'
import { useOS } from '../store.ts'

/** A real link (crawlable, middle-click works) that opens a ChrisOS window in place. */
export function OSLink({
  to,
  className,
  children,
  ...rest
}: {
  to: WinId
  className?: string
  children: ReactNode
  'aria-label'?: string
  'aria-current'?: 'page' | 'true'
}) {
  const open = useOS((s) => s.open)
  const onClick = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    open(to)
  }
  return (
    <a href={routeFor(to)} className={className} onClick={onClick} {...rest}>
      {children}
    </a>
  )
}
