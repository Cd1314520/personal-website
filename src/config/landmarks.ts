// Island landmarks: small monuments that open one content entry (not a building/folder).
// `position` is [x, z] like buildings.ts; `radius` keeps grass and lamps off the footprint.
export const LANDMARKS = [
  {
    id: 'podium',
    label: 'BlindSpot · 2nd place',
    tagline: 'Houston Hackathon 2026, 2nd of 22 teams.',
    entry: 'blindspot',
    color: '#8AA2FF',
    position: [21.5, -8],
    radius: 4.5,
  },
] as const

export type Landmark = (typeof LANDMARKS)[number]
