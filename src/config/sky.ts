// Island seasons and day/night. Everything the scene changes per season or time of day lives here;
// the base colors are the warm palette from REDESIGN_PLAN §4. Adding or retuning a look = editing data.

export const SEASON_IDS = ['spring', 'summer', 'fall', 'winter'] as const
export type SeasonId = (typeof SEASON_IDS)[number]
export const TIME_IDS = ['day', 'night'] as const
export type TimeId = (typeof TIME_IDS)[number]
export type Sky = { season: SeasonId; time: TimeId }

/** Falling/floating things. `null` = clear air. */
export type Particle = 'petal' | 'leaf' | 'snow' | 'firefly'

export type SeasonLook = {
  label: string
  sky: string
  skyNight: string
  /** Island top and roads (winter = snow). */
  top: string
  road: string
  /** Three tree crown colors, used round-robin. */
  trees: [string, string, string]
  grass: string
  /** 0..1 scale of the grass tufts (winter: tips poking out of the snow). */
  grassHeight: number
  /** Ground dots: 4 colors; `amount` = share of spots used; `lift` 1 = flowers on stems, 0 = leaves lying flat. */
  flowers: { colors: [string, string, string, string]; amount: number; lift: number }
  /** Snow caps on roofs and treetops. */
  snow: boolean
  particles: { day: Particle | null; night: Particle | null; colors: string[] }
}

export const SEASONS: Record<SeasonId, SeasonLook> = {
  spring: {
    label: 'Spring',
    sky: '#F6B59A',
    skyNight: '#2A2550',
    top: '#F8D6AE',
    road: '#EEC196',
    trees: ['#F29BB2', '#FFC4D3', '#E7869E'],
    grass: '#A8B85A',
    grassHeight: 0.85,
    flowers: { colors: ['#FFFFFF', '#F29BB2', '#FFD166', '#FFC4D3'], amount: 1, lift: 1 },
    snow: false,
    particles: { day: 'petal', night: 'petal', colors: ['#FFC4D3', '#FFFFFF', '#F29BB2'] },
  },
  summer: {
    label: 'Summer',
    sky: '#F2AE72',
    skyNight: '#1F2550',
    top: '#F8D2A6',
    road: '#ECBB8C',
    trees: ['#8E9E3E', '#A6AB48', '#7C8F36'],
    grass: '#8E9E3E',
    grassHeight: 1,
    flowers: { colors: ['#FFD166', '#F2785C', '#FFF3E2', '#FFD166'], amount: 0.45, lift: 1 },
    snow: false,
    particles: { day: null, night: 'firefly', colors: ['#FFE27A'] },
  },
  fall: {
    label: 'Fall',
    sky: '#EE9C66',
    skyNight: '#2B2347',
    top: '#F5C99A',
    road: '#EAB585',
    trees: ['#D9763A', '#C2502E', '#E6A23C'],
    grass: '#C9A24E',
    grassHeight: 0.8,
    flowers: { colors: ['#C2502E', '#E6A23C', '#D9763A', '#B5452A'], amount: 0.9, lift: 0 },
    snow: false,
    particles: { day: 'leaf', night: 'leaf', colors: ['#D9763A', '#C2502E', '#E6A23C'] },
  },
  winter: {
    label: 'Winter',
    sky: '#EBC6AE',
    skyNight: '#252C52',
    top: '#FFF7EF',
    road: '#EED8C4',
    trees: ['#B0603A', '#9E5634', '#BF6E44'],
    grass: '#C8BFA8',
    grassHeight: 0.3,
    flowers: { colors: ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'], amount: 0, lift: 0 },
    snow: true,
    particles: { day: 'snow', night: 'snow', colors: ['#FFFFFF'] },
  },
}

export type TimeLook = {
  label: string
  /** Hemisphere light (sky color, ground color, intensity). */
  hemi: [string, string, number]
  /** Sun by day, moon by night (color, intensity). */
  sun: [string, number]
  /** 0..1: windows, doors, street lamps, headlights, stars and moon. */
  glow: number
}

export const TIMES: Record<TimeId, TimeLook> = {
  day: { label: 'Day', hemi: ['#FFF3E2', '#C97F45', 1.6], sun: ['#FFFFFF', 2.4], glow: 0 },
  night: { label: 'Night', hemi: ['#8290D8', '#3A2E5C', 0.8], sun: ['#AFC0FF', 0.75], glow: 1 },
}

/** Local hours that count as day: [from, to). */
export const DAY_HOURS = [7, 19] as const

/** Meteorological seasons by month (northern hemisphere), day/night by the visitor's local clock. */
export function autoSky(now: Date): Sky {
  const m = now.getMonth() + 1
  const season: SeasonId = m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'fall'
  const h = now.getHours()
  return { season, time: h >= DAY_HOURS[0] && h < DAY_HOURS[1] ? 'day' : 'night' }
}
