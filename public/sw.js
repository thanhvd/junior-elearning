// Little Explorer service worker (p5-device-offline D2). Hand-written, no library.
// - Install: saves the app shell of this build (from /asset-manifest.json). It takes over only when a page of this same
//   build asks (src/offline.ts `adoptWorker`): that page already runs this version, so nothing changes under it and nothing
//   reloads. Without that a new worker would wait for every old tab to close, which one tab (or an iOS Home Screen app) may never do.
// - Pages: network first, the saved shell when offline. Pictures and MP3s: only what "Save for offline use" saved
//   (checked by SHA-256 in the page), with byte ranges for <audio>; anything not saved goes to the network as usual.
// - Only same-origin GET over http(s). Never touches localStorage, never sends anything, never caches learning data.
const BUILD = '__BUILD__'
const SHELL = 'le-shell-' + BUILD
const CONTENT = 'le-content'

const manifest = () => caches.open(SHELL).then((c) => c.match('/asset-manifest.json')).then((r) => r && r.json())

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const res = await fetch('/asset-manifest.json', { cache: 'reload' })
      const list = await res.clone().json()
      if (list.build !== BUILD) throw new Error('asset-manifest.json is from another build') // a deploy is half done: try later
      const cache = await caches.open(SHELL)
      await cache.addAll(list.shell.map((x) => new Request(x.url, { cache: 'reload' })))
      await cache.put('/asset-manifest.json', res)
    })(),
  )
})

self.addEventListener('message', (e) => {
  if (e.data?.type === 'take-over' && e.data.build === BUILD) self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith('le-shell-') && name !== SHELL) await caches.delete(name)
      // Saved pictures and MP3s this build no longer lists, or lists with another hash.
      const list = await manifest()
      if (list) {
        const want = new Map(list.content.map((x) => [x.url, x.sha256]))
        const cache = await caches.open(CONTENT)
        for (const req of await cache.keys()) {
          const path = new URL(req.url).pathname
          const res = await cache.match(req)
          if (want.get(path) !== res?.headers.get('x-sha256')) await cache.delete(req)
        }
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin || !url.protocol.startsWith('http')) return
  if (req.mode === 'navigate') return e.respondWith(fetch(req).catch(() => shell('/')))
  if (url.pathname === '/asset-manifest.json') return e.respondWith(fetch(req).catch(() => shell('/asset-manifest.json')))
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest')
    // Any saved shell, the waiting new one included: a page reloaded after a deploy asks for the new build's files.
    return e.respondWith(caches.match(url.pathname).then((hit) => hit || fetch(req)))
  if (url.pathname.startsWith('/content/')) return e.respondWith(content(req, url.pathname))
})

async function shell(path) {
  const hit = await caches.open(SHELL).then((c) => c.match(path))
  return hit || Response.error()
}

/** A saved file, whole or the byte range asked for (Safari plays <audio> only from 206 answers). */
async function content(req, path) {
  const hit = await caches.open(CONTENT).then((c) => c.match(path))
  if (!hit) return fetch(req)
  const range = req.headers.get('range')
  if (!range) return hit
  const blob = await hit.blob()
  const size = blob.size
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim())
  let start = m && m[1] !== '' ? Number(m[1]) : NaN
  let end = m && m[2] !== '' ? Number(m[2]) : size - 1
  if (m && m[1] === '' && m[2] !== '') [start, end] = [Math.max(0, size - Number(m[2])), size - 1] // the last n bytes
  if (!(start >= 0 && start < size && start <= end)) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } })
  end = Math.min(end, size - 1)
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      'content-type': hit.headers.get('content-type') || 'application/octet-stream',
      'content-range': `bytes ${start}-${end}/${size}`,
      'content-length': String(end - start + 1),
      'accept-ranges': 'bytes',
    },
  })
}

