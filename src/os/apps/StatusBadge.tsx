import type { Entry } from '../../content/types.ts'

export function StatusBadge({ status }: { status: Entry['status'] }) {
  return (
    <span className={`badge badge-${status}`}>
      {status === 'active' && <span className="badge-dot" aria-hidden="true" />}
      {status}
    </span>
  )
}
