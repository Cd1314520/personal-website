import { useEffect, type MouseEvent, type ReactNode } from 'react'
import type { FolderId } from '../config/buildings.ts'
import { content, entryBySlug, folderById, FOLDERS } from '../content/index.ts'
import type { WinId } from '../routes.ts'
import { topWindow, useOS, type Win } from '../store.ts'
import { AboutApp } from './apps/AboutApp.tsx'
import { ContactApp } from './apps/ContactApp.tsx'
import { EntryApp } from './apps/EntryApp.tsx'
import { FolderApp } from './apps/FolderApp.tsx'
import { ResumeApp } from './apps/ResumeApp.tsx'
import { TerminalApp } from './apps/TerminalApp.tsx'
import { DocIcon, FolderIcon, GitHubIcon, LinkedInIcon, MailIcon, TerminalIcon, UserIcon } from './icons.tsx'
import { OSLink } from './OSLink.tsx'
import { Window } from './Window.tsx'

function windowFor(id: WinId): { title: string; width: number; variant?: 'dark'; body: ReactNode } {
  if (id.startsWith('folder:')) {
    const folder = id.slice(7) as FolderId
    return { title: `~/${folderById.get(folder)!.label}`, width: 560, body: <FolderApp folder={folder} /> }
  }
  if (id.startsWith('entry:')) {
    const slug = id.slice(6)
    const e = entryBySlug.get(slug)!
    return { title: `${e.slug}.md`, width: 720, body: <EntryApp slug={slug} /> }
  }
  switch (id) {
    case 'resume':
      return { title: 'Résumé', width: 720, body: <ResumeApp /> }
    case 'contact':
      return { title: 'Contact', width: 520, body: <ContactApp /> }
    case 'about':
      return { title: 'About.txt', width: 560, body: <AboutApp /> }
    default:
      return { title: 'chris@uh — zsh', width: 620, variant: 'dark', body: <TerminalApp /> }
  }
}

/** Esc closes the front window (or, with none open, goes back to the island), unless it would throw away typed text. */
function useEscapeToClose() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const t = e.target
      if ((t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) && t.value) return
      const os = useOS.getState()
      const top = topWindow(os.windows)
      if (top) os.close(top.id)
      else os.toIsland()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
}

const DESKTOP_ICONS: { to: WinId; label: string; icon: ReactNode }[] = [
  ...FOLDERS.map((f) => ({ to: `folder:${f.id}` as WinId, label: f.label, icon: <FolderIcon color={f.color} /> })),
  {
    to: 'about',
    label: 'About.txt',
    icon: (
      <span className="file-icon file-note">
        <UserIcon />
      </span>
    ),
  },
  {
    to: 'resume',
    label: 'Résumé',
    icon: (
      <span className="file-icon file-mint">
        <DocIcon />
      </span>
    ),
  },
  {
    to: 'terminal',
    label: 'Terminal',
    icon: (
      <span className="file-icon file-dark">
        <TerminalIcon />
      </span>
    ),
  },
]

export function ChrisOS() {
  useEscapeToClose()
  const windows = useOS((s) => s.windows)
  const top = topWindow(windows)
  const islandAvailable = useOS((s) => s.islandAvailable)
  const { profile } = content
  const toIsland = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    useOS.getState().toIsland()
  }

  return (
    <div className="os">
      <header className="menubar">
        <h1 className="menubar-brand">
          <span aria-hidden="true">◆ </span>ChrisOS
          <span className="sr-only">
            : the portfolio of {profile.preferredName} ({profile.name}), {profile.headline}
          </span>
        </h1>
        <nav aria-label="Main" className="menubar-nav">
          <OSLink to="about">About</OSLink>
          <OSLink to="terminal">Terminal</OSLink>
          <OSLink to="contact">Contact</OSLink>
        </nav>
        <OSLink to="resume" className="menubar-resume">
          Résumé
        </OSLink>
        {islandAvailable && (
          <a href="/" className="menubar-island" onClick={toIsland}>
            ← Back to island
          </a>
        )}
      </header>

      <main className="desktop">
        <nav aria-label="Desktop" className="icons">
          {DESKTOP_ICONS.map((i) => (
            <OSLink key={i.to} to={i.to} className="icon">
              {i.icon}
              <span className="icon-label">{i.label}</span>
            </OSLink>
          ))}
        </nav>

        {windows.map((w: Win) => {
          const { body, ...rest } = windowFor(w.id)
          return (
            <Window key={w.id} win={w} isTop={w.id === top?.id} {...rest}>
              {body}
            </Window>
          )
        })}

        <nav aria-label="Dock" className="dock">
          <OSLink to="terminal" className="dock-btn dock-dark" aria-label="Terminal">
            <TerminalIcon />
          </OSLink>
          <OSLink to="about" className="dock-btn dock-note" aria-label="About">
            <UserIcon />
          </OSLink>
          <OSLink to="resume" className="dock-btn dock-mint" aria-label="Résumé">
            <DocIcon />
          </OSLink>
          <OSLink to="contact" className="dock-btn dock-pink" aria-label="Contact">
            <MailIcon />
          </OSLink>
          <a href={profile.links.github} className="dock-btn" aria-label="GitHub">
            <GitHubIcon />
          </a>
          <a href={profile.links.linkedin} className="dock-btn dock-sky" aria-label="LinkedIn">
            <LinkedInIcon />
          </a>
        </nav>
      </main>
    </div>
  )
}
