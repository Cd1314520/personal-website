import type { BuildingId } from './buildings.ts'

// The three printed résumés link to /resume. Each version highlights projects from these buildings.
export const RESUME_VERSIONS = [
  {
    id: 'robotics',
    label: 'Robotics',
    file: '/resume/chris-dong-robotics.pdf',
    focus: ['robotics', 'hardware', 'research'],
  },
  { id: 'ai', label: 'AI', file: '/resume/chris-dong-ai.pdf', focus: ['ai', 'research'] },
  { id: 'ee', label: 'EE', file: '/resume/chris-dong-ee.pdf', focus: ['hardware', 'research', 'robotics'] },
] as const satisfies readonly { id: string; label: string; file: string; focus: readonly BuildingId[] }[]
