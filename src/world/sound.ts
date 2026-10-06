// Island sound, off by default. Everything is synthesized with WebAudio (no audio files): short
// effects for hops, the honk and going inside, plus quiet ambience (breeze, birds by day in spring and
// summer, crickets at night). Safe to import on the server: nothing touches `window` until used.
import { createStore } from 'zustand/vanilla'
import type { Sky } from '../config/sky.ts'
import { bindStore } from '../lib/bindStore.ts'

const KEY = 'island-sound'

const store = createStore<{ on: boolean }>()(() => ({ on: false }))
export const useSound = bindStore(store)

let ctx: AudioContext | null = null
let master: GainNode

function audio() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.6
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

type ToneOpts = { to?: number; type?: OscillatorType; gain?: number; delay?: number }
function tone(freq: number, dur: number, { to, type = 'sine', gain = 0.15, delay = 0 }: ToneOpts = {}) {
  const a = audio()
  const t = a.currentTime + delay
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + dur + 0.05)
}

const EFFECTS = {
  hop: () => tone(330, 0.18, { to: 660, type: 'triangle', gain: 0.1 }),
  land: () => tone(150, 0.12, { to: 90, gain: 0.14 }),
  honk: () => {
    for (const delay of [0, 0.3]) for (const f of [392, 494]) tone(f, 0.24, { type: 'square', gain: 0.045, delay })
  },
  enter: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { gain: 0.08, delay: i * 0.08 })),
}
export type Effect = keyof typeof EFFECTS

export function play(name: Effect) {
  if (store.getState().on) EFFECTS[name]()
}

/** Restore the saved choice (call once on the client). Audio itself starts on the next user gesture. */
export function initSound() {
  try {
    if (localStorage.getItem(KEY) === 'on') store.setState({ on: true })
  } catch {
    // Storage blocked: stays off.
  }
}

export function setSound(on: boolean) {
  store.setState({ on })
  try {
    if (on) localStorage.setItem(KEY, 'on')
    else localStorage.removeItem(KEY)
  } catch {
    // Storage blocked: the choice lasts for this visit.
  }
  if (on) audio() // created inside the click, so browsers allow it
}

// ---- Ambience ----

let breeze: { src: AudioBufferSourceNode; gain: GainNode } | null = null
let timer = 0

function startBreeze(level: number) {
  const a = audio()
  if (!breeze) {
    const buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = a.createBufferSource()
    src.buffer = buf
    src.loop = true
    const filter = a.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 380
    const gain = a.createGain()
    gain.gain.value = 0
    src.connect(filter).connect(gain).connect(master)
    src.start()
    breeze = { src, gain }
  }
  breeze.gain.gain.setTargetAtTime(level, a.currentTime, 0.8)
}

function stopBreeze() {
  if (!breeze || !ctx) return
  const b = breeze
  breeze = null
  b.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3)
  b.src.stop(ctx.currentTime + 1.5)
}

const chirp = () => {
  const base = 2400 + Math.random() * 900
  for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++)
    tone(base, 0.08, { to: base * 1.35, gain: 0.03, delay: i * 0.13 })
}
const cricket = () => {
  for (let i = 0; i < 3; i++) tone(4300, 0.035, { gain: 0.018, delay: i * 0.06 })
}

/** Ambience for the current sky, or null to stop (sound off, island hidden, tab in the background). */
export function setAmbience(sky: Sky | null) {
  window.clearTimeout(timer)
  if (!sky || !store.getState().on) return stopBreeze()
  startBreeze(sky.season === 'fall' || sky.season === 'winter' ? 0.05 : 0.03)
  const night = sky.time === 'night'
  const birds = !night && (sky.season === 'spring' || sky.season === 'summer')
  if (!night && !birds) return
  const loop = () => {
    if (night) cricket()
    else chirp()
    timer = window.setTimeout(loop, night ? 700 + Math.random() * 900 : 2500 + Math.random() * 4500)
  }
  timer = window.setTimeout(loop, 600)
}
