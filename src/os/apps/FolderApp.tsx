import type { FolderId } from '../../config/buildings.ts'
import { entriesIn, entryDates, folderById } from '../../content/index.ts'
import { FolderIcon } from '../icons.tsx'
import { OSLink } from '../OSLink.tsx'
import { StatusBadge } from './StatusBadge.tsx'

export function FolderApp({ folder }: { folder: FolderId }) {
  const f = folderById.get(folder)!
  const entries = entriesIn(folder)
  const active = entries.filter((e) => e.status === 'active').length

  return (
    <div className="folder">
      <div className="folder-head">
        <FolderIcon color={f.color} size={52} />
        <div>
          <h3 className="folder-name">{f.label}</h3>
          <p className="folder-tagline">{f.tagline}</p>
        </div>
      </div>
      <ul className="folder-list">
        {entries.map((e) => {
          const also = e.buildings.filter((b) => b !== folder).map((b) => folderById.get(b)!.label)
          return (
            <li key={e.slug}>
              <OSLink to={`entry:${e.slug}`} className="folder-row">
                <span className="folder-row-text">
                  <span className="folder-row-title">{e.title}</span>
                  <span className="folder-row-meta">
                    {e.kind === 'experience' ? `${e.org} · ` : ''}
                    {entryDates(e)}
                  </span>
                  {also.length > 0 && <span className="folder-row-also">also in: {also.join(', ')}</span>}
                </span>
                <StatusBadge status={e.status} />
              </OSLink>
            </li>
          )
        })}
      </ul>
      <p className="win-footer">
        {entries.length} item{entries.length === 1 ? '' : 's'}
        {active > 0 && ` · ${active} active`}
      </p>
    </div>
  )
}
