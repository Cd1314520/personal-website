import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/jetbrains-mono'
import '@fontsource/dm-mono/400.css'
import '@fontsource/dm-mono/500.css'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { useState } from 'react'
import { ChrisOS } from './os/ChrisOS.tsx'
import './os/os.css'
import { useOS } from './store.ts'
import { useUrlSync } from './useUrlSync.ts'
import { IslandShell } from './world/IslandShell.tsx'
import './world/island.css'

export default function App() {
  useUrlSync()
  const scene = useOS((s) => s.scene)
  const islandAvailable = useOS((s) => s.islandAvailable)
  // The island mounts the first time it's shown and then stays (paused) so going back out is instant.
  const [islandMounted, setIslandMounted] = useState(scene === 'island')
  if (scene === 'island' && !islandMounted) setIslandMounted(true)

  return (
    <>
      {islandAvailable && islandMounted && <IslandShell active={scene === 'island'} />}
      {scene === 'os' && <ChrisOS />}
      <Analytics />
      <SpeedInsights />
    </>
  )
}
