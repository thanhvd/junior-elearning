import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { logEvent } from './log.ts'
import { adoptWorker } from './offline.ts'
import { ErrorBoundary } from './ui/ErrorBoundary.tsx'
import './styles.css'

// Technical log (p5-device-offline D7). Capture phase: a picture that fails to load fires 'error' on the img, which does not bubble.
addEventListener(
  'error',
  (e) => {
    const t = e.target
    if (t instanceof HTMLImageElement) {
      if (new URL(t.src, location.href).pathname.startsWith('/content/')) logEvent('image-error', t.src)
    } else if (e instanceof ErrorEvent) logEvent('script-error', e.filename || undefined)
  },
  true,
)
addEventListener('unhandledrejection', (e) => logEvent('promise-error', e.reason instanceof Error ? e.reason.name : undefined))

// Offline (D2): production only, and only where the browser has service workers (not over plain http).
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').then(adoptWorker, () => {}))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
