// A08, A09 (p6-local-inference D4): WebGPU only after a real start; on failure one WASM try, never a third; memory → lighter model.
import { describe, expect, it, vi } from 'vitest'
import type { DeviceRule } from '../flag.ts'
import { AsrError, deviceClass, formFactor, isMemoryError, startBackend, type Backend } from './backend.ts'

const rule = (backends: Backend[]): DeviceRule => ({ model: 'Xenova/whisper-tiny.en', backends, autoEligible: false, warmTimeoutMs: 15000, maxDownloadMiB: 120 })

describe('startBackend', () => {
  it('A08: an adapter exists but requestDevice throws → that try is freed, WASM once, no third try', async () => {
    const dispose = vi.fn()
    const open = vi.fn(async (b: Backend) => {
      if (b === 'webgpu') {
        dispose() // what asrClient does before rejecting: frees that worker
        throw new Error('requestDevice failed')
      }
      return 'session'
    })
    expect(await startBackend(rule(['webgpu', 'wasm']), open, async () => true)).toEqual({ session: 'session', backend: 'wasm' })
    expect(open.mock.calls.map((c) => c[0])).toEqual(['webgpu', 'wasm'])
    expect(dispose).toHaveBeenCalledTimes(1)
  })

  it('both fail → failed, exactly two tries', async () => {
    const open = vi.fn(async () => {
      throw new Error('nope')
    })
    await expect(startBackend(rule(['webgpu', 'wasm']), open, async () => true)).rejects.toMatchObject({ code: 'failed' })
    expect(open).toHaveBeenCalledTimes(2)
  })

  it('cancelled during the WebGPU try (Coach off, model removed) → cancelled, WASM never tried', async () => {
    const open = vi.fn(async () => {
      throw new AsrError('cancelled')
    })
    await expect(startBackend(rule(['webgpu', 'wasm']), open, async () => true)).rejects.toMatchObject({ code: 'cancelled' })
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('no adapter → WebGPU is never tried', async () => {
    const open = vi.fn(async () => 'ok')
    expect((await startBackend(rule(['webgpu', 'wasm']), open, async () => false)).backend).toBe('wasm')
    expect(open.mock.calls).toEqual([['wasm']])
  })

  it('A09: WASM out of memory → out-of-memory (Setup asks for a lighter model)', async () => {
    const open = vi.fn(async () => {
      throw new RangeError('WebAssembly.Memory(): could not allocate memory')
    })
    await expect(startBackend(rule(['wasm']), open, async () => false)).rejects.toEqual(new AsrError('out-of-memory'))
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('memory errors are recognised by name or words', () => {
    expect(isMemoryError(new RangeError('x'))).toBe(true)
    expect(isMemoryError(new Error('Aborted(OOM)'))).toBe(true)
    expect(isMemoryError(new Error('failed to fetch'))).toBe(false)
  })
})

describe('device class', () => {
  it('iPad (desktop user agent with touch), iPhone, Android phone, desktop', () => {
    expect(formFactor('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.0 Safari/605.1.15', 5)).toBe('tablet')
    expect(formFactor('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148', 5)).toBe('phone')
    expect(formFactor('Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari/537.36', 5)).toBe('phone')
    expect(formFactor('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/140 Safari/537.36', 0)).toBe('desktop')
    expect(deviceClass(true, 'desktop')).toBe('desktop-webgpu')
    expect(deviceClass(true, 'tablet')).toBe('tablet-wasm')
  })
})
