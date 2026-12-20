// R4 path 1 (p6-pronunciation-research D5): CTC forced alignment of a KNOWN target phone sequence and GOP-style phone
// evidence. Pure functions, no DOM. Research only: the app never imports this file.
// The evidence is a number per phone, never a verdict: alignment always "succeeds" on any audio, right or wrong (D3).

/** ARPAbet (CMUdict, en-US) → espeak IPA tokens of the wav2vec2 espeak vocabulary. A fixed engineering map, US-based. */
export const ARPA_TO_IPA: Record<string, string> = {
  AA: 'ɑː', AE: 'æ', AH: 'ʌ', AH0: 'ə', AO: 'ɔː', AW: 'aʊ', AY: 'aɪ', B: 'b', CH: 'tʃ', D: 'd', DH: 'ð', EH: 'ɛ',
  ER: 'ɜː', ER0: 'ɚ', EY: 'eɪ', F: 'f', G: 'ɡ', HH: 'h', IH: 'ɪ', IY: 'iː', JH: 'dʒ', K: 'k', L: 'l', M: 'm', N: 'n',
  NG: 'ŋ', OW: 'oʊ', OY: 'ɔɪ', P: 'p', R: 'ɹ', S: 's', SH: 'ʃ', T: 't', TH: 'θ', UH: 'ʊ', UW: 'uː', V: 'v', W: 'w',
  Y: 'j', Z: 'z', ZH: 'ʒ',
}

/** "B ER1 D" → ['b', 'ɜː', 'd']. Unstressed AH/ER keep their own reduced vowel. */
export function arpaToIpa(phones: string): string[] {
  return phones.split(' ').map((p) => {
    const base = p.replace(/[012]$/, '')
    const ipa = ARPA_TO_IPA[p.endsWith('0') && ARPA_TO_IPA[p] ? p : base]
    if (!ipa) throw new Error(`no IPA for ${p}`)
    return ipa
  })
}

/** Row-wise log-softmax of logits [T][V] (flat, row-major). */
export function logSoftmax(logits: Float32Array, T: number, V: number): Float32Array {
  const out = new Float32Array(T * V)
  for (let t = 0; t < T; t++) {
    let max = -Infinity
    for (let v = 0; v < V; v++) max = Math.max(max, logits[t * V + v])
    let sum = 0
    for (let v = 0; v < V; v++) sum += Math.exp(logits[t * V + v] - max)
    const lse = max + Math.log(sum)
    for (let v = 0; v < V; v++) out[t * V + v] = logits[t * V + v] - lse
  }
  return out
}

/**
 * Viterbi CTC alignment of `labels` (token ids, no blank) over log-probs [T][V]. Returns, per label, its frames
 * [start, end] (inclusive), or null when the audio is too short for the sequence (T < labels + repeats).
 */
export function ctcAlign(logp: Float32Array, T: number, V: number, labels: number[], blank = 0): [number, number][] | null {
  const S = 2 * labels.length + 1
  const sym = (s: number) => (s % 2 === 0 ? blank : labels[(s - 1) / 2])
  let prev = new Float64Array(S).fill(-Infinity)
  const back = new Int32Array(T * S)
  prev[0] = logp[sym(0)]
  if (S > 1) prev[1] = logp[sym(1)]
  for (let t = 1; t < T; t++) {
    const cur = new Float64Array(S).fill(-Infinity)
    for (let s = 0; s < S; s++) {
      let best = prev[s], from = s
      if (s >= 1 && prev[s - 1] > best) { best = prev[s - 1]; from = s - 1 }
      if (s >= 2 && sym(s) !== blank && sym(s) !== sym(s - 2) && prev[s - 2] > best) { best = prev[s - 2]; from = s - 2 }
      if (best === -Infinity) continue
      cur[s] = best + logp[t * V + sym(s)]
      back[t * S + s] = from
    }
    prev = cur
  }
  let s = S > 1 && prev[S - 2] > prev[S - 1] ? S - 2 : S - 1
  if (prev[s] === -Infinity) return null
  const spans: [number, number][] = labels.map(() => [-1, -1])
  for (let t = T - 1; t >= 0; t--) {
    if (s % 2 === 1) { const i = (s - 1) / 2; spans[i][0] = t; if (spans[i][1] < 0) spans[i][1] = t }
    if (t > 0) s = back[t * S + s]
  }
  return spans
}

export interface PhoneEvidence { phone: string; start: number; end: number; lpp: number; gop: number; heard: string }

/**
 * GOP-NN style evidence per target phone (Hu et al. 2015, as the Kaldi recipe): over the phone's aligned frames,
 * LPP = mean log p(phone), GOP = LPP − mean max log p(any non-blank). 0 = the model's top phone; more negative = less like it.
 */
export function phoneEvidence(logp: Float32Array, T: number, V: number, target: string[], vocab: Record<string, number>, blank = 0): PhoneEvidence[] | null {
  const ids = target.map((p) => {
    if (!(p in vocab)) throw new Error(`phone ${p} not in the model vocabulary`)
    return vocab[p]
  })
  const spans = ctcAlign(logp, T, V, ids, blank)
  if (!spans) return null
  const names = Object.fromEntries(Object.entries(vocab).map(([k, v]) => [v, k]))
  return spans.map(([a, b], i) => {
    let lpp = 0, top = 0
    const votes: Record<number, number> = {}
    for (let t = a; t <= b; t++) {
      lpp += logp[t * V + ids[i]]
      let m = -Infinity, arg = 0
      for (let v = 0; v < V; v++) if (v !== blank && logp[t * V + v] > m) { m = logp[t * V + v]; arg = v }
      top += m
      votes[arg] = (votes[arg] ?? 0) + 1
    }
    const n = b - a + 1
    const heard = +Object.entries(votes).sort((x, y) => y[1] - x[1])[0][0]
    return { phone: target[i], start: a, end: b, lpp: lpp / n, gop: (lpp - top) / n, heard: names[heard] }
  })
}

/** Greedy CTC decode (what the model hears, unconstrained): best token per frame, repeats merged, blanks dropped. */
export function greedy(logp: Float32Array, T: number, V: number, vocab: Record<string, number>, blank = 0): string[] {
  const names = Object.fromEntries(Object.entries(vocab).map(([k, v]) => [v, k]))
  const out: string[] = []
  let last = -1
  for (let t = 0; t < T; t++) {
    let m = -Infinity, arg = 0
    for (let v = 0; v < V; v++) if (logp[t * V + v] > m) { m = logp[t * V + v]; arg = v }
    if (arg !== last && arg !== blank) out.push(names[arg])
    last = arg
  }
  return out
}

/** 16-bit PCM mono WAV → Float32Array and its sample rate (the `say` clips; enough for this prototype). */
export function decodeWav(buf: ArrayBuffer): { pcm: Float32Array; rate: number } {
  const dv = new DataView(buf)
  let off = 12, rate = 16000, bits = 16, channels = 1
  while (off + 8 <= dv.byteLength) {
    const id = String.fromCharCode(dv.getUint8(off), dv.getUint8(off + 1), dv.getUint8(off + 2), dv.getUint8(off + 3))
    const size = dv.getUint32(off + 4, true)
    if (id === 'fmt ') { channels = dv.getUint16(off + 10, true); rate = dv.getUint32(off + 12, true); bits = dv.getUint16(off + 22, true) }
    if (id === 'data') {
      if (bits !== 16 || channels !== 1) throw new Error('only 16-bit mono WAV')
      const n = Math.floor(Math.min(size, dv.byteLength - off - 8) / 2)
      const pcm = new Float32Array(n)
      for (let i = 0; i < n; i++) pcm[i] = dv.getInt16(off + 8 + i * 2, true) / 32768
      return { pcm, rate }
    }
    off += 8 + size + (size % 2)
  }
  throw new Error('no data chunk')
}
