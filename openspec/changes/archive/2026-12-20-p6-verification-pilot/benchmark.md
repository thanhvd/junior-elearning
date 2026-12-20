# Benchmark held-out tổng hợp — p6-verification-pilot 2.1

Chạy 2026-12-20 trên máy dev (macOS, Playwright headless), app revision `25bc273` + thay đổi của change này (chưa commit lúc chạy), model pack theo `speaking-models.lock.json` (tiny.en `79fb389`, base.en `95bf40a`, q8, ORT WASM `ort-wasm-simd-threaded.asyncify`, 1 luồng). Lệnh:

```bash
scripts/make-voice-fixtures.sh   # 94 WAV tổng hợp (giọng người lớn macOS), test-results/voice, không commit
BENCH_DIR=<tmp> node scripts/bench-speaking.mjs --only chromium-wasm --set heldout --evaluate --out <tmp>/benchmark.md
BENCH_DIR=<tmp> node scripts/bench-speaking.mjs --only webkit-wasm --set heldout
BENCH_DIR=<tmp> COVERAGE_REPORT=1 COVERAGE_OUT=<tmp>/benchmark.md npx vitest run src/speaking/coverage.test.ts
```

`--set heldout` = 34 câu held-out (30 nhãn đúng, 4 nhãn sai) + bộ quality (2 im lặng, 1 ồn, 2 nhỏ, 2 clipped, 2 stereo). Chỉ câu clean + usable vào bảng; im lặng/ồn chấm qua mọi rubric auto. **SYNTHETIC — không thay benchmark giọng thật (task 2.2) và mẫu số nhỏ: pilot insufficient theo §11.1.** Quyết định cohort: design D7 (`p6-policy-3`).

### Xenova/whisper-base.en · Chromium WASM (desktop-wasm) · SYNTHETIC

Silence/noise: 0 verified over every auto rubric · adversarial (label incorrect): 0 verified. Pass = held-out, clean, ≥ 3 correct-labelled, precision ≥ 95 %, false rejection ≤ 5 %, coverage ≥ 80 %, 0 rule errors.

| Set | Family | Usable | Correct-labelled | Verified (right/all) | Retry on correct | Decided / usable | Transcript errors | Rule errors | Pass |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| heldout | colour | 5 | 5 | 4/4 | 0/5 | 4/5 | 1 | 0 | yes |
| heldout | compare | 2 | 1 | 1/1 | 0/1 | 1/2 | 0 | 0 | no |
| heldout | language | 5 | 5 | 5/5 | 0/5 | 5/5 | 0 | 0 | yes |
| heldout | number | 6 | 5 | 5/5 | 0/5 | 6/6 | 0 | 0 | yes |
| heldout | picture | 3 | 3 | 3/3 | 0/3 | 3/3 | 0 | 0 | yes |
| heldout | plural | 3 | 2 | 2/2 | 0/2 | 2/3 | 0 | 0 | no |
| heldout | word | 7 | 7 | 4/4 | 0/7 | 4/7 | 3 | 0 | no |

Held-out, every family: verified right 24/24 · retry on correct 0/28 · decided 25/31 usable.

Warm latency: median 2542 ms, P95 2671 ms (n = 42); 3–8 s audio: median 2599 ms, P95 2682 ms (n = 8).

### Xenova/whisper-base.en · WebKit WASM (desktop-wasm) · SYNTHETIC

Silence/noise: 0 verified over every auto rubric · adversarial (label incorrect): 0 verified. Pass = held-out, clean, ≥ 3 correct-labelled, precision ≥ 95 %, false rejection ≤ 5 %, coverage ≥ 80 %, 0 rule errors.

| Set | Family | Usable | Correct-labelled | Verified (right/all) | Retry on correct | Decided / usable | Transcript errors | Rule errors | Pass |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| heldout | colour | 5 | 5 | 3/3 | 0/5 | 3/5 | 2 | 0 | no |
| heldout | compare | 2 | 1 | 1/1 | 0/1 | 1/2 | 0 | 0 | no |
| heldout | language | 5 | 5 | 5/5 | 0/5 | 5/5 | 0 | 0 | yes |
| heldout | number | 6 | 5 | 5/5 | 0/5 | 6/6 | 0 | 0 | yes |
| heldout | picture | 3 | 3 | 3/3 | 0/3 | 3/3 | 0 | 0 | yes |
| heldout | plural | 3 | 2 | 2/2 | 0/2 | 2/3 | 0 | 0 | no |
| heldout | word | 7 | 7 | 4/4 | 0/7 | 4/7 | 3 | 0 | no |

Held-out, every family: verified right 23/23 · retry on correct 0/28 · decided 24/31 usable.

Warm latency: median 2506 ms, P95 2616 ms (n = 42); 3–8 s audio: median 2585 ms, P95 2626 ms (n = 8).

### Xenova/whisper-tiny.en · Chromium WASM (desktop-wasm) · SYNTHETIC

Silence/noise: 0 verified over every auto rubric · adversarial (label incorrect): 0 verified. Pass = held-out, clean, ≥ 3 correct-labelled, precision ≥ 95 %, false rejection ≤ 5 %, coverage ≥ 80 %, 0 rule errors.

| Set | Family | Usable | Correct-labelled | Verified (right/all) | Retry on correct | Decided / usable | Transcript errors | Rule errors | Pass |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| heldout | colour | 5 | 5 | 2/2 | 0/5 | 2/5 | 3 | 0 | no |
| heldout | compare | 2 | 1 | 1/1 | 0/1 | 2/2 | 0 | 0 | no |
| heldout | language | 5 | 5 | 5/5 | 0/5 | 5/5 | 0 | 0 | yes |
| heldout | number | 6 | 5 | 4/4 | 0/5 | 5/6 | 1 | 0 | yes |
| heldout | picture | 3 | 3 | 3/3 | 0/3 | 3/3 | 0 | 0 | yes |
| heldout | plural | 3 | 2 | 1/1 | 0/2 | 1/3 | 1 | 0 | no |
| heldout | word | 7 | 7 | 2/2 | 0/7 | 2/7 | 5 | 0 | no |

Held-out, every family: verified right 18/18 · retry on correct 0/28 · decided 20/31 usable.

Warm latency: median 1149 ms, P95 1206 ms (n = 42); 3–8 s audio: median 1183 ms, P95 1214 ms (n = 8).

### Xenova/whisper-tiny.en · WebKit WASM (desktop-wasm) · SYNTHETIC

Silence/noise: 0 verified over every auto rubric · adversarial (label incorrect): 0 verified. Pass = held-out, clean, ≥ 3 correct-labelled, precision ≥ 95 %, false rejection ≤ 5 %, coverage ≥ 80 %, 0 rule errors.

| Set | Family | Usable | Correct-labelled | Verified (right/all) | Retry on correct | Decided / usable | Transcript errors | Rule errors | Pass |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| heldout | colour | 5 | 5 | 3/3 | 0/5 | 3/5 | 2 | 0 | no |
| heldout | compare | 2 | 1 | 1/1 | 0/1 | 2/2 | 0 | 0 | no |
| heldout | language | 5 | 5 | 5/5 | 0/5 | 5/5 | 0 | 0 | yes |
| heldout | number | 6 | 5 | 3/3 | 0/5 | 4/6 | 2 | 0 | no |
| heldout | picture | 3 | 3 | 3/3 | 0/3 | 3/3 | 0 | 0 | yes |
| heldout | plural | 3 | 2 | 1/1 | 0/2 | 1/3 | 1 | 0 | no |
| heldout | word | 7 | 7 | 2/2 | 0/7 | 2/7 | 5 | 0 | no |

Held-out, every family: verified right 18/18 · retry on correct 0/28 · decided 20/31 usable.

Warm latency: median 1118 ms, P95 1176 ms (n = 42); 3–8 s audio: median 1148 ms, P95 1215 ms (n = 8).

Cohorts in policy.json (p6-policy-3): Xenova/whisper-tiny.en · picture · desktop-wasm; Xenova/whisper-tiny.en · language · desktop-wasm; Xenova/whisper-base.en · number · desktop-wasm; Xenova/whisper-base.en · picture · desktop-wasm; Xenova/whisper-base.en · language · desktop-wasm.
