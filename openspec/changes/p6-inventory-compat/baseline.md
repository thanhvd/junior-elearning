# Baseline Phase 1–5 (mốc 6.0)

Đo ngày 20/12/2026 trên macOS (Darwin 27.3), `main` tại `c1ec134` (trước change), rồi lại sau change. Log đầy đủ ở `evidence/` (gitignored): `baseline-release-check.log`, `after-release-check.log`, `versions.txt`, `expect-counts-*.txt`, `p6-flag-off-screens.before*.json`.

## Môi trường và dependency (`npm ls --depth=0`)

Node v24.13.0, npm 11.6.2. react 19.3.1, react-dom 19.3.1; dev: @playwright/test 1.66.1, @types/node 26.6.12, @types/react 19.3.4, @types/react-dom 19.3.0, @vitejs/plugin-react 6.3.1, typescript 7.1.2, vite 8.4.4, vitest 5.1.2. Change này không cài/cập nhật dependency.

## Kết quả

| Đo | Trước change (`c1ec134`) | Sau change |
|---|---|---|
| `npm run release-check` | PASS, 226 s | PASS, 229 s |
| Vitest (`npm test`) | 21 tệp, 338 test, ≈ 0.7 s | 24 tệp, 355 test, ≈ 0.7 s |
| `tsc -b` | sạch | sạch |
| `vite build` | ≈ 0.3 s, `index-*.js` 533 kB, css 56 kB | ≈ 0.25 s, cùng cỡ |
| `build-offline` | build `9a4884cc1671` · shell 8 tệp 0.6 MB · content 418 tệp 25.1 MB | build `738b7389f52a` · shell 8 tệp 0.6 MB · content 418 tệp 25.1 MB |
| `dist/` | ≈ 30 MB (content ≈ 30 MB, assets 580 kB) | 31.1 MB (content 30.4 MB, assets 580 kB) |
| Playwright (chromium + webkit + offline) | 390 passed, 21 skipped (3.7 min); 201 chromium, 201 webkit, 9 offline | 392 passed, 21 skipped (3.7 min); + `coach-flag.spec.ts` ×2 |
| Test flaky | không | không |
| `openspec validate --all --strict` | 50/50 | 50/50 |
| Số `expect(` trong test | 2255 | 2328; không tệp nào giảm |
| Checksum `docs/` Phase 1–5 | — | PASS (bước mới của release-check) |

21 test skipped = các ca chỉ chạy trên Chromium (`test.skip` theo trình duyệt ở `exam.spec.ts`, `interactions.spec.ts`, `theme.spec.ts`), bị bỏ trên WebKit — có từ trước, không đổi.

## Danh sách màn hình flag Off

`e2e/fixtures/p6-flag-off-screens.json` (heading + tên nút của Home, Learn · Speaking, thẻ nói, Garden Quest chặng 7, Parent Hub). So với bản chụp trước change (`evidence/p6-flag-off-screens.before.norm.json`) chỉ khác một nút: "Play together4 cards · 0/1 rounds done" → "Play together5 cards · 0/1 rounds done" (thẻ P4R-05, design Q1).
