import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/gabarito'
import '@fontsource/shantell-sans/latin-400.css'
import '@fontsource/shantell-sans/latin-ext-400.css'
import './index.css'
import App from './App.tsx'
import { clearMeasurements } from './lib/text.ts'
import { startPersistence } from './store/persist.ts'

startPersistence()

// Text is measured to wrap it into lines, so the font should be loaded first.
const font = document.fonts.load('400 18px "Shantell Sans"').catch(() => [])
await Promise.race([font, new Promise((done) => setTimeout(done, 1500))])
clearMeasurements()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
