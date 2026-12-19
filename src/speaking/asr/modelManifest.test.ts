// p6-model-spike D7: the pinned packs stay same-origin, hashed and within the PHASE-6 §2.3 budget.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BUDGET, MIB, ortVersion, pack, packs } from './modelManifest.ts'

describe('speaking model packs', () => {
  it('pins tiny.en (light) and base.en (full) at 40-character commit SHAs', () => {
    expect(packs.map((p) => [p.id, p.tier])).toEqual([['Xenova/whisper-tiny.en', 'light'], ['Xenova/whisper-base.en', 'full']])
    for (const p of packs) expect(p.revision).toMatch(/^[0-9a-f]{40}$/)
  })

  it('serves every file from /models/ on this origin, with a size and a SHA-256', () => {
    for (const p of packs)
      for (const f of [...p.files, ...p.runtime]) {
        expect(f.url).toMatch(/^\/models\/[\w./-]+$/)
        expect(f.url).not.toContain('..')
        expect(f.size).toBeGreaterThan(0)
        expect(f.sha256).toMatch(/^[0-9a-f]{64}$/)
      }
  })

  it('keeps model + runtime within budget: light ≤ 120 MiB, full ≤ 250 MiB', () => {
    for (const p of packs) expect(p.bytes).toBeLessThanOrEqual(BUDGET[p.tier])
    expect(BUDGET).toEqual({ light: 120 * MIB, full: 250 * MIB })
  })

  it('has the q8 encoder and merged decoder, the files the pipeline reads, and the licences', () => {
    for (const p of packs) {
      const names = p.files.map((f) => f.url.slice(p.path.length + 1))
      expect(p.dtype).toBe('q8')
      for (const n of ['config.json', 'generation_config.json', 'preprocessor_config.json', 'tokenizer.json', 'tokenizer_config.json',
        'onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx', 'LICENSE', 'LICENSE-whisper']) expect(names).toContain(n)
    }
    expect(packs[0].runtime.map((f) => f.url.split('/').pop())).toContain('LICENSE')
    expect(pack('Xenova/whisper-base.en')?.licence).toMatch(/Apache-2\.0.*MIT/)
  })

  it('uses the ONNX Runtime Web that package-lock.json resolves for Transformers.js', () => {
    const npm = JSON.parse(readFileSync('package-lock.json', 'utf8')).packages
    expect(npm['node_modules/@huggingface/transformers'].version).toBe('4.3.2')
    expect(npm['node_modules/@huggingface/transformers'].dependencies['onnxruntime-web']).toBe(ortVersion)
    expect(npm['node_modules/onnxruntime-web'].version).toBe(ortVersion)
  })
})
