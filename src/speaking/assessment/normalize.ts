// Controlled normalisation (p6-coverage-evaluation D3, PHASE-6 §6.1 step 1). Pure: no worker, DOM, storage or time.
// NFKC, lower case, straight apostrophes, contractions by context, numbers 1–20 as digits, lone fillers out. Negation,
// order, plurals and multi-word phrases stay; a near-sounding word is never "corrected". Clause ends (. , ; ! ? and
// "but") become one "." token so the evaluator can scope a negation; phrases never match across it.

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
const NUMBER: Record<string, string> = Object.fromEntries(NUMBERS.map((w, i) => [w, String(i + 1)]))
const FILLERS = new Set(['um', 'umm', 'uh', 'uhm', 'er', 'erm', 'hm', 'hmm', 'mm'])
/** Words after which "'s" means "is" (or "has" before got/been); after any other word it stays (a possessive). */
const S_IS = new Set(['it', 'he', 'she', 'that', 'there', 'here', 'what', 'where', 'who', 'how', 'name', 'this'])
const NOT: Record<string, string[]> = { "can't": ['can', 'not'], cannot: ['can', 'not'], "won't": ['will', 'not'], "shan't": ['shall', 'not'], "ain't": ['is', 'not'] }
const ENDINGS: [string, string][] = [["'m", 'am'], ["'re", 'are'], ["'ve", 'have'], ["'ll", 'will']]

export const BOUNDARY = '.'

export function normalize(rawText: string): string[] {
  const text = rawText.normalize('NFKC').toLowerCase().replace(/[\u2018\u2019\u02bc`´]/g, "'")
    .replace(/[.,;:!?…]+|\bbut\b/g, ` ${BOUNDARY} `)
    .replace(/[^a-z0-9'. ]+/g, ' ') // hyphens, quotes, dashes, other signs: a space (T-shirt = t shirt)
  const out: string[] = []
  const words = text.split(/\s+/).map((w) => w.replace(/^'+|'+$/g, '')).filter(Boolean)
  words.forEach((w, i) => {
    if (w === BOUNDARY) return out.at(-1) !== BOUNDARY && out.length > 0 && out.push(BOUNDARY)
    if (FILLERS.has(w)) return
    if (NOT[w]) return out.push(...NOT[w])
    if (w.endsWith("n't")) return out.push(w.slice(0, -3), 'not')
    for (const [end, full] of ENDINGS) if (w.endsWith(end)) return out.push(w.slice(0, -end.length), full)
    if (w.endsWith("'s") && S_IS.has(w.slice(0, -2))) {
      const next = words[i + 1]
      return out.push(w.slice(0, -2), next === 'got' || next === 'been' ? 'has' : 'is')
    }
    out.push(NUMBER[w] ?? w)
  })
  while (out.at(-1) === BOUNDARY) out.pop()
  return out
}

/** Text as the evaluator compares it: normalised tokens, clause marks out ("It’s a T-shirt." → "it is a t shirt"). */
export const norm = (s: string) => normalize(s).filter((t) => t !== BOUNDARY).join(' ')
