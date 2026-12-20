// Speaking Coach model pack (p6-model-spike D1). Runs before `vite build`; no dependencies.
// Reads speaking-models.lock.json and makes public/models/ hold exactly the files it lists, each checked by SHA-256:
//   - model files: downloaded from https://huggingface.co/<id>/resolve/<revision>/<path> (revision = a commit SHA, never
//     changes) into public/models/<id>/<revision>/<path>, through a .part file, kept only when the SHA-256 matches;
//   - ONNX Runtime Web files: copied from node_modules/onnxruntime-web/dist/ into public/models/ort/<version>/;
//   - licence files (`from`): copied from this repo into the folder they cover.
// A file already there with the right SHA-256 is kept, so a deploy checkout downloads only once per revision (public/models/
// is gitignored and stays between deploys). Anything else in public/models/ (an old revision, a .part) is removed, so
// dist/models/ = the lock. Exit 1, naming the file, when a file can't be had or doesn't match: the build stops and the live
// site stays as it is.
//
//   node scripts/fetch-models.mjs               check / download / copy (npm run models; part of npm run build)
//   node scripts/fetch-models.mjs --write-lock  dev only: download, hash and write size + sha256 into the lock (checked
//                                               against the Hugging Face API: size of every file, SHA-256 of LFS files)
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmdirSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const LOCK = 'speaking-models.lock.json'
const OUT = 'public/models'
const ORT = 'node_modules/onnxruntime-web'
const HF = 'https://huggingface.co'
const writeLock = process.argv.includes('--write-lock')
const lock = JSON.parse(readFileSync(LOCK, 'utf8'))

const fail = (msg) => {
  console.error(`fetch-models: ${msg}`)
  process.exit(1)
}
const hashFile = (file) =>
  new Promise((ok, ko) => {
    const h = createHash('sha256')
    createReadStream(file).on('data', (d) => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', ko)
  })
// lstat: a symlink inside public/models/ is removed as a link, never followed (nothing outside public/models/ is touched).
const walk = (dir) => (existsSync(dir) ? readdirSync(dir).flatMap((n) => (lstatSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)])) : [])
// Lock entries become paths: plain relative segments only (no '..', '.', absolute path or backslash), and inside public/models/.
const SEGMENT = /^\w[\w.+-]*$/
const safePath = (p, what) => {
  if (typeof p !== 'string' || !p.split('/').every((s) => SEGMENT.test(s))) fail(`${what}: "${p}" is not a plain relative path`)
  return p
}
const inside = (dest) => {
  if (!resolve(dest).startsWith(resolve(OUT) + sep)) fail(`${dest} is outside ${OUT}`)
  return dest
}
const checkEntry = (f, what) => {
  safePath(f.path, what)
  if (f.from !== undefined) safePath(f.from, `${what} from`)
  if (!writeLock && !(Number.isInteger(f.size) && f.size > 0 && /^[0-9a-f]{64}$/.test(f.sha256))) fail(`${what}: needs a size and a SHA-256`)
}

// One run at a time: Playwright starts two builds at once, and two runs would write the same .part files and prune each
// other's. A lock folder (mkdir is atomic) outside public/ (so no build copies it), holding the owner's pid; a lock whose
// process is gone is taken over. The second run then only checks what the first one fetched.
const LOCK_DIR = 'node_modules/.fetch-models.lock'
for (;;) {
  try {
    mkdirSync(LOCK_DIR)
    writeFileSync(join(LOCK_DIR, 'pid'), String(process.pid))
    process.on('exit', () => rmSync(LOCK_DIR, { recursive: true, force: true }))
    break
  } catch (e) {
    if (e.code !== 'EEXIST') throw e
  }
  let pid = NaN
  try {
    pid = Number(readFileSync(join(LOCK_DIR, 'pid'), 'utf8'))
  } catch {
    /* the owner has not written its pid yet */
  }
  let alive = true
  try {
    if (Number.isInteger(pid)) process.kill(pid, 0)
  } catch (e) {
    alive = e.code === 'EPERM'
  }
  if (!alive) rmSync(LOCK_DIR, { recursive: true, force: true })
  else await new Promise((r) => setTimeout(r, 500))
}

const ortVersion = JSON.parse(readFileSync(join(ORT, 'package.json'), 'utf8')).version
if (lock.runtime.version !== ortVersion) {
  if (!writeLock) fail(`the lock pins onnxruntime-web ${lock.runtime.version} but node_modules has ${ortVersion}. Run npm ci, or update the lock with --write-lock.`)
  lock.runtime.version = ortVersion
}

// Every file the lock lists: where it goes, where it comes from.
const jobs = []
for (const m of lock.models) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(m.id) || m.id.split('/').some((s) => !SEGMENT.test(s))) fail(`model id "${m.id}" must be <org>/<name>`)
  if (!/^[0-9a-f]{40}$/.test(m.revision)) fail(`${m.id}: revision must be a 40-character commit SHA`)
  for (const f of m.files) {
    checkEntry(f, `${m.id} file`)
    jobs.push({ f, dest: inside(join(OUT, m.id, m.revision, f.path)), from: f.from, url: f.from ? null : `${HF}/${m.id}/resolve/${m.revision}/${f.path}` })
  }
}
safePath(lock.runtime.version, 'runtime version')
for (const f of lock.runtime.files) {
  checkEntry(f, 'runtime file')
  jobs.push({ f, dest: inside(join(OUT, 'ort', lock.runtime.version, f.path)), from: f.from ?? join(ORT, 'dist', f.path), url: null })
}

async function download(url, dest) {
  mkdirSync(dirname(dest), { recursive: true })
  const part = dest + '.part'
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15 * 60_000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  await pipeline(Readable.fromWeb(res.body), createWriteStream(part))
  return part
}

async function copy(from, dest) {
  mkdirSync(dirname(dest), { recursive: true })
  const part = dest + '.part'
  await pipeline(createReadStream(from), createWriteStream(part))
  return part
}

let fetched = 0
let kept = 0
for (const { f, dest, from, url } of jobs) {
  const want = f.sha256
  if (existsSync(dest) && want && (await hashFile(dest)) === want) {
    kept++
    continue
  }
  if (existsSync(dest) && want) console.log(`fetch-models: ${dest} has the wrong SHA-256, fetching it again`)
  let part
  for (let attempt = 1; ; attempt++) {
    try {
      part = url ? await download(url, dest) : await copy(from, dest)
      break
    } catch (e) {
      if (attempt === 2 || !url) fail(`cannot get ${dest} from ${url ?? from}: ${e.cause?.code ?? e.message}`)
      console.log(`fetch-models: ${dest}: ${e.cause?.code ?? e.message}, trying again`)
    }
  }
  const got = await hashFile(part)
  const size = statSync(part).size
  if (writeLock) Object.assign(f, { size, sha256: got })
  else if (got !== want || size !== f.size) {
    unlinkSync(part)
    fail(`${dest}: SHA-256 ${got} (${size} bytes) from ${url ?? from} does not match the lock (${want}, ${f.size} bytes)`)
  }
  renameSync(part, dest)
  fetched++
  if (url) console.log(`fetch-models: ${dest} (${(size / 1048576).toFixed(1)} MiB)`)
}

// Sizes for files kept from an earlier run in --write-lock mode, and the check against the Hugging Face API.
if (writeLock) {
  for (const { f, dest } of jobs) Object.assign(f, { size: statSync(dest).size, sha256: await hashFile(dest) })
  for (const m of lock.models) {
    const res = await fetch(`${HF}/api/models/${m.id}/tree/${m.revision}?recursive=true`)
    if (!res.ok) fail(`Hugging Face API: HTTP ${res.status} for ${m.id}`)
    const tree = new Map((await res.json()).map((e) => [e.path, e]))
    for (const f of m.files.filter((f) => !f.from)) {
      const e = tree.get(f.path)
      if (!e || e.size !== f.size || (e.lfs && e.lfs.oid !== f.sha256)) fail(`${m.id}@${m.revision}/${f.path} differs from the Hugging Face API listing`)
    }
  }
  writeFileSync(LOCK, JSON.stringify(lock, null, 2) + '\n')
  console.log(`fetch-models: wrote ${LOCK}`)
}

// public/models/ holds the lock and nothing else.
const wanted = new Set(jobs.map((j) => j.dest))
let removed = 0
for (const file of walk(OUT)) if (!wanted.has(file)) (unlinkSync(file), removed++)
const prune = (dir) => {
  for (const n of readdirSync(dir)) if (lstatSync(join(dir, n)).isDirectory()) prune(join(dir, n))
  if (dir !== OUT && readdirSync(dir).length === 0) rmdirSync(dir)
}
if (existsSync(OUT)) prune(OUT)

const total = jobs.reduce((n, j) => n + j.f.size, 0)
console.log(`fetch-models: ${jobs.length} files ${(total / 1048576).toFixed(1)} MiB in ${relative('.', OUT)} · ${kept} kept, ${fetched} fetched, ${removed} removed`)
