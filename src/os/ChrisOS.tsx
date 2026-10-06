import { useEffect, type ReactNode } from 'react'
import type { FolderId } from '../config/buildings.ts'
import { content, entryBySlug, folderById, FOLDERS } from '../content/index.ts'
import { metaFor, routeFor, type WinId } from '../routes.ts'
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

/** Keeps the address bar and <title> in sync with the front window, and handles back/forward. */
function useUrlSync() {
  useEffect(() => {
    document.title = metaFor(window.location.pathname).title
    const unsubscribe = useOS.subscribe((s, prev) => {
      const top = topWindow(s.windows)
      if (top?.id === topWindow(prev.windows)?.id) return
      const path = top ? routeFor(top.id) : '/os'
      if (path === window.location.pathname) return
      if (s.nav === 'push') window.history.pushState(null, '', path)
      else window.history.replaceState(null, '', path)
      document.title = metaFor(path).title
    })
    const onPop = () => {
      useOS.getState().showPath(window.location.pathname)
      document.title = metaFor(window.location.pathname).title
    }
    window.addEventListener('popstate', onPop)
    return () => {
      unsubscribe()
      window.removeEventListener('popstate', onPop)
    }
  }, [])
}

/** Esc closes the front window, unless it would throw away text being typed. */
function useEscapeToClose() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const t = e.target
      if ((t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) && t.value) return
      const top = topWindow(useOS.getState().windows)
      if (top) useOS.getState().close(top.id)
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
    label: 'Résumé.pdf',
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
  useUrlSync()
  useEscapeToClose()
  const windows = useOS((s) => s.windows)
  const top = topWindow(windows)
  const { profile } = content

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
