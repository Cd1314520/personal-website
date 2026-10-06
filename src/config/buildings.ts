// Island buildings = content categories. Adding a building is one entry here:
// `position` is [x, z] on the island (center 0,0; camera looks from +x,+z), `model` picks its shape.
export const BUILDINGS = [
  {
    id: 'robotics',
    label: 'Robot Lab',
    tagline: 'Arms, rovers and drones: things that move.',
    color: '#FF8FA3',
    position: [-15, -15],
    model: 'lab',
  },
  {
    id: 'hardware',
    label: 'Circuit Workshop',
    tagline: 'PCBs, power and embedded devices.',
    color: '#FFD166',
    position: [15, -15],
    model: 'workshop',
  },
  {
    id: 'ai',
    label: 'Agent HQ',
    tagline: 'LLM systems, agents and automation.',
    color: '#8AA2FF',
    position: [-15, 15],
    model: 'tower',
  },
  {
    id: 'research',
    label: 'Research Center',
    tagline: 'Simulation, ML and lab research.',
    color: '#B8F2C8',
    position: [15, 15],
    model: 'dome',
  },
  {
    id: 'career',
    label: 'Career Office',
    tagline: 'Experience, certifications and résumés.',
    color: '#FFF4C2',
    position: [27, -8],
    model: 'hall',
  },
] as const

export type Building = (typeof BUILDINGS)[number]
export type BuildingId = Building['id']
export type BuildingModel = Building['model']

// Archive is a ChrisOS folder only, never a building on the island.
export const ARCHIVE = { id: 'archive', label: 'Archive', tagline: 'Older projects.', color: '#C9C7C1' } as const

export const FOLDER_IDS = [...BUILDINGS.map((b) => b.id), ARCHIVE.id] as const
export type FolderId = BuildingId | typeof ARCHIVE.id
