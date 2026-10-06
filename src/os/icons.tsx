// Inline stroke icons (24×24) plus the chunky folder used on the desktop.
import type { ReactNode } from 'react'

function Icon({ children, size = 24 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export function FolderIcon({ color, size = 56 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size * 0.8125} viewBox="0 0 64 52" aria-hidden="true">
      <path
        d="M2 8a4 4 0 0 1 4-4h18l6 6h28a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4Z"
        fill={color}
        stroke="#0B0B0B"
        strokeWidth="2"
      />
    </svg>
  )
}

export const TerminalIcon = () => (
  <Icon>
    <polyline points="5 8 9 12 5 16" />
    <line x1="12" y1="17" x2="19" y2="17" />
  </Icon>
)

export const MailIcon = () => (
  <Icon>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <polyline points="3 7 12 13 21 7" />
  </Icon>
)

export const DocIcon = () => (
  <Icon>
    <path d="M6 2h9l5 5v15H6Z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="9" y1="13" x2="16" y2="13" />
    <line x1="9" y1="17" x2="16" y2="17" />
  </Icon>
)

export const UserIcon = () => (
  <Icon>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </Icon>
)

export const GitHubIcon = () => (
  <Icon>
    <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3.1-.4 6.4-1.5 6.4-7A5.4 5.4 0 0 0 20 4.8 5.1 5.1 0 0 0 19.9 1S18.7.7 16 2.5a13.4 13.4 0 0 0-7 0C6.3.7 5.1 1 5.1 1A5.1 5.1 0 0 0 5 4.8a5.4 5.4 0 0 0-1.5 3.7c0 5.4 3.3 6.6 6.4 7a3.4 3.4 0 0 0-.9 2.6V22" />
  </Icon>
)

export const LinkedInIcon = () => (
  <Icon>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </Icon>
)

export const DownloadIcon = () => (
  <Icon size={18}>
    <path d="M12 3v12" />
    <polyline points="7 10 12 15 17 10" />
    <path d="M5 21h14" />
  </Icon>
)

export const ExternalIcon = () => (
  <Icon size={18}>
    <path d="M14 4h6v6" />
    <path d="M20 4l-9 9" />
    <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </Icon>
)
