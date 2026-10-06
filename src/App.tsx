import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/jetbrains-mono'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { ChrisOS } from './os/ChrisOS.tsx'
import './os/os.css'

// Phase 2 adds the island in front of ChrisOS; until then every route is the desktop.
export default function App() {
  return (
    <>
      <ChrisOS />
      <Analytics />
      <SpeedInsights />
    </>
  )
}
