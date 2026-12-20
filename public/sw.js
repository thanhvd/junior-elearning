// Little Explorer service worker (p5-device-offline D2). Hand-written, no library.
// - Install: saves the app shell of this build (from /asset-manifest.json). It takes over only when a page of this same
//   build asks (src/offline.ts `adoptWorker`): that page already runs this version, so nothing changes under it and nothing
//   reloads. Without that a new worker would wait for every old tab to close, which one tab (or an iOS Home Screen app) may never do.
// - Pages: network first, the saved shell when offline. Pictures and MP3s: only what "Save for offline use" saved
//   (checked by SHA-256 in the page), with byte ranges for <audio>; anything not saved goes to the network as usual.
// - Speaking Coach (p6-local-inference D2): /models/ and /assets/speaking/ come from Cache Storage once a grown-up tapped
//   "Download model" (the page saves and checks them). A new build installed on a device that has a model pack saves its
//   own Coach chunk too, so the Coach still works offline after a deploy. This worker never deletes a le-model-* cache.
// - Only same-origin GET over http(s). Never touches localStorage, never sends anything, never caches learning data.
const BUILD = '__BUILD__'
const SHELL = 'le-shell-' + BUILD
const CONTENT = 'le-content'
const SPEAKING = 'le-speaking-' + BUILD
// The Coach worker's own CSP, put in by scripts/build-offline.mjs from deploy/nginx.conf (the one source). A worker takes its
// policy from its script's response: a saved copy carries the same header the network copy gets, so offline = online.
const WORKER_CSP = '__WORKER_CSP__'

const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('')
/** This build's Coach chunk, checked by SHA-256, only where a model pack was downloaded. A failure fails the install (tried again later). */
async function saveCoachChunk(list) {
  if (!(await caches.keys()).some((n) => n.startsWith('le-model-'))) return
  const cache = await caches.open(SPEAKING)
  for (const e of (list.speaking || []).filter((x) => x.url.startsWith('/assets/speaking/'))) {
    const res = await fetch(e.url, { cache: 'reload' })
    const buf = res.ok ? await res.arrayBuffer() : null
    if (!buf || hex(await crypto.subtle.digest('SHA-256', buf)) !== e.sha256) throw new Error('Coach chunk ' + e.url)
    await cache.put(e.url, new Response(buf, { headers: { 'content-type': e.url.endsWith('.js') ? 'text/javascript' : 'text/plain', 'x-sha256': e.sha256 } }))
  }
}

const manifest = () => caches.open(SHELL).then((c) => c.match('/asset-manifest.json')).then((r) => r && r.json())

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const res = await fetch('/asset-manifest.json', { cache: 'reload' })
      const list = await res.clone().json()
      if (list.build !== BUILD) throw new Error('asset-manifest.json is from another build') // a deploy is half done: try later
      const cache = await caches.open(SHELL)
      await cache.addAll(list.shell.map((x) => new Request(x.url, { cache: 'reload' })))
      await saveCoachChunk(list)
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
      // Older builds' shells and Coach chunks. Model packs (le-model-*) are never deleted here: only the page removes them.
      for (const name of await caches.keys())
        if ((name.startsWith('le-shell-') && name !== SHELL) || (name.startsWith('le-speaking-') && name !== SPEAKING)) await caches.delete(name)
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
  if (url.pathname.startsWith('/assets/speaking/')) return e.respondWith(caches.match(url.pathname).then((hit) => (hit ? withCsp(hit) : fetch(req))))
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || url.pathname.startsWith('/models/') || url.pathname === '/manifest.webmanifest')
    // Any saved shell, the waiting new one included: a page reloaded after a deploy asks for the new build's files.
    // /models/: the model pack, once downloaded (D2).
    return e.respondWith(caches.match(url.pathname).then((hit) => hit || fetch(req)))
  if (url.pathname.startsWith('/content/')) return e.respondWith(content(req, url.pathname))
})

function withCsp(res) {
  const headers = new Headers(res.headers)
  headers.set('content-security-policy', WORKER_CSP)
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
}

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

