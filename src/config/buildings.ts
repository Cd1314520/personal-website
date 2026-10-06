// Island buildings = content categories. Adding a building is one entry here;
// island position and prop type get added in Phase 2.
export const BUILDINGS = [
  { id: 'robotics', label: 'Robot Lab', tagline: 'Arms, rovers and drones: things that move.', color: '#FF8FA3' },
  { id: 'hardware', label: 'Circuit Workshop', tagline: 'PCBs, power and embedded devices.', color: '#FFD166' },
  { id: 'ai', label: 'Agent HQ', tagline: 'LLM systems, agents and automation.', color: '#8AA2FF' },
  { id: 'research', label: 'Research Center', tagline: 'Simulation, ML and lab research.', color: '#B8F2C8' },
  { id: 'career', label: 'Career Office', tagline: 'Experience, certifications and résumés.', color: '#FFF4C2' },
] as const

export type BuildingId = (typeof BUILDINGS)[number]['id']

// Archive is a ChrisOS folder only, never a building on the island.
export const ARCHIVE = { id: 'archive', label: 'Archive', tagline: 'Older projects.', color: '#C9C7C1' } as const

export const FOLDER_IDS = [...BUILDINGS.map((b) => b.id), ARCHIVE.id] as const
export type FolderId = BuildingId | typeof ARCHIVE.id
