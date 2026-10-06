// Server entry used only by scripts/prerender.ts to turn each route into static HTML.
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App.tsx'
import { content } from './content/index.ts'
import { allRoutes, metaFor } from './routes.ts'
import { initialState, useOS } from './store.ts'

export { allRoutes, content, metaFor }

export function render(path: string): string {
  useOS.setState({ ...initialState(path), nav: 'replace', focusRequest: null })
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
