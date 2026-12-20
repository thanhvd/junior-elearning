// node --test 'research/pronunciation/*.test.mjs'   (research only, not part of `npm test`)
// The R4 prototype server goes on the LAN with --host (README, iPad): it must not serve the rest of the repo.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer as http } from 'node:http'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const dir = fileURLToPath(new URL('.', import.meta.url))
const repo = fileURLToPath(new URL('../../', import.meta.url))

test('the research dev server serves its page, never docs/, data/, work/ or src/ through /@fs/', async () => {
  const vite = await createServer({ configFile: `${dir}vite.config.ts`, logLevel: 'silent', server: { middlewareMode: true, ws: false } })
  const srv = http(vite.middlewares).listen(0)
  await new Promise((r) => srv.once('listening', r))
  const get = async (p) => (await fetch(`http://localhost:${srv.address().port}${p}`)).status
  try {
    assert.equal(await get('/main.ts'), 200)
    // files kept in git (a missing file would get the SPA fallback); data/, work/ and docs/ sit under the same denied root
    for (const p of ['package.json', 'src/content/practice/speaking.json', 'research/pronunciation/report.md', 'research/pronunciation/lexicon.json'])
      assert.equal(await get(`/@fs${repo}${p}`), 403, p)
    assert.equal(await get('/clips/..%2f..%2fREADME.md'), 404)
  } finally {
    srv.close()
    await vite.close()
  }
})
