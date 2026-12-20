# Acceptance — Phase 6 Local AI Speaking Coach

Điền khi áp `p6-verification-pilot`. Mỗi dòng: app revision (commit), trình duyệt/thiết bị, model/runtime, fixture, expected, actual, trạng thái (Pass / Fail / Not run / Pilot insufficient), evidence (tên test + output, ảnh trong `evidence/`, hoặc ghi chú ký tên-ngày). **Không ghi Pass khi chưa chạy** (PHASE-6 §11.2). Loại: `auto` (Vitest/Playwright), `auto-synthetic` (fixture giọng tổng hợp — không thay giọng thật), `manual` (thiết bị thật, bé, phụ huynh).

## 1. Test matrix kỹ thuật (§11.2, 43 ca)

| ID | Test | Expected | Loại · nơi chạy | Revision | Thiết bị | Model/runtime | Fixture | Actual | Trạng thái | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| A01 | Vào trang/AI Off, mở lesson | Không xin quyền micro | auto · `e2e/coach-flag.spec.ts`, `e2e/mic.spec.ts` | | | | | | Not run | |
| A02 | Từ chối quyền, không có microphone | English message + Speak together, không đánh sai | auto · `e2e/mic.spec.ts`, `e2e/coach.spec.ts`; manual · iPad Safari | | | | | | Not run | |
| A03 | Xin phép rồi hủy/đổi profile, permission resolve muộn | Stop track, không recorder, không lưu | auto · `capture.test.ts`, `e2e/mic.spec.ts` (WebKit) | | | | | | Not run | |
| A04 | Chrome WebM, Safari MP4/default; 44.1/48k stereo | PCM mono 16k, duration hợp lệ | auto · `prepare.test.ts`, `e2e/mic.spec.ts`; manual · iPad Safari | | | | | | Not run | |
| A05 | Zero audio, NaN, 0 byte, rất ngắn | Không verified, lỗi kỹ thuật riêng | auto · `prepare.test.ts`, `coachController.test.ts` | | | | | | Not run | |
| A06 | Noise, clipping, giọng rất nhỏ | Quality flag/retry, không kết luận học sai | auto · `quality.test.ts`; auto-synthetic · bench | | | | | | Not run | |
| A07 | Gói tải dở, offline trước tải, hết quota | Error rõ, hủy được, không Ready giả | auto · `modelCache.test.ts`, `e2e/setup.spec.ts` | | | | | | Not run | |
| A08 | WebGPU có API nhưng init fail | Worker giải phóng, một lần fallback WASM | auto · `backend.test.ts`, `e2e/asr.spec.ts` | | | | | | Not run | |
| A09 | WASM memory fail, model quá chậm | Chọn model nhẹ hoặc manual | auto · `backend.test.ts`; manual · iPad | | | | | | Not run | |
| A10 | Đổi thẻ/profile hoặc ẩn trang khi đang thu | Dừng tracks/TTS/playback, fresh epoch | auto · `capture.test.ts`, `asrClient.test.ts`, `e2e/coach.spec.ts` | | | | | | Not run | |
| A11 | Timeout inference, response muộn/lặp | Hủy, discard, không ghi nhầm | auto · `asrClient.test.ts` | | | | | | Not run | |
| A12 | Hallucination từ silence hoặc lặp | Không verified | auto · `silenceGate.test.ts`; auto-synthetic · bench im lặng/ồn | | | | | | Not run | |
| A13 | Hear myself rồi Next/Cancel | Playback stop, URL revoke, không blob persist | auto · `replay.test.ts`, `e2e/mic.spec.ts` | | | | | | Not run | |
| B01 | Red / It's red / The colour is red (P2C-01) | Đúng ý | auto · `evaluate.test.ts` | | | | | | Not run | |
| B02 | Not red, blue (P2C-01) | Không verified | auto · `evaluate.test.ts` | | | | | | Not run | |
| B03 | Three, 3, thirteen (P2N-03) | Hai đúng, thirteen khác | auto · `evaluate.test.ts`, `normalize.test.ts` | | | | | | Not run | |
| B04 | Mum/mother, dad/father, grey/gray | Alias đúng context, không thêm concept | auto · `evaluate.test.ts` | | | | | | Not run | |
| B05 | Two feet / two foots, fish / fishes | Plural variants đã duyệt, không sửa text | auto · `evaluate.test.ts` | | | | | | Not run | |
| B06 | I don't like apples; yes/no question | Giữ negation, đúng trợ động từ | auto · `evaluate.test.ts` | | | | | | Not run | |
| B07 | She riding a horse + sentence-required | Thiếu is candidate; prompt mở đánh riêng | auto · `evaluate.test.ts` | | | | | | Not run | |
| B08 | P5D-01 đảo A/B | Không verified | auto · `evaluate.test.ts` | | | | | | Not run | |
| B09 | P5W cục tẩy thật, P6-05 tranh tự chọn | Không suy vị trí/nội dung | auto · `evaluate.test.ts` | | | | | | Not run | |
| B10 | PC1-03 đủ 4 đảo thứ tự, thiếu leaf | verified / partial | auto · `evaluate.test.ts` | | | | | | Not run | |
| B11 | PC3-01 wood ×2 + glass, paper | Ba distinct | auto · `evaluate.test.ts` | | | | | | Not run | |
| B12 | PC1-04 light, not water; PC3-04 đọc động tác | Không auto pass | auto · `evaluate.test.ts` | | | | | | Not run | |
| B13 | P1-01 nói tên, personal prompt | Private/parent, không lưu transcript | auto · `evaluate.test.ts`, `e2e/speaking-history.spec.ts` | | | | | | Not run | |
| B14 | Từ ngoài alias, câu hai ý mâu thuẫn | Uncertain/manual | auto · `evaluate.test.ts` | | | | | | Not run | |
| B15 | Draft rubric, ID trùng/thiếu, model-policy mismatch | Auto disabled; validation fail | auto · `content.test.ts`, `evaluate.test.ts` | | | | | | Not run | |
| C01 | Flag Off, mở mock/science/garden | Legacy và mẫu số nguyên, không attempt AI | auto · `e2e/coach-flag.spec.ts` | | | | | | Not run | |
| C02 | Hai profile tên giống nhau, result muộn | Chỉ ID đúng | auto · `speakingAdapter.test.ts`, `e2e/speaking-history.spec.ts` | | | | | | Not run | |
| C03 | Double Next, duplicate callback/restore copy | Attempt/reward một lần | auto · `speakingAdapter.test.ts`, `rewards.test.ts` | | | | | | Not run | |
| C04 | Parent xác nhận khác AI | Giữ AI, parent riêng | auto · `e2e/speaking-history.spec.ts` | | | | | | Not run | |
| C05 | Hint trước/sau verified, retry, save/continue | Hỗ trợ đúng thời điểm, first try giữ | auto · `coachController.test.ts`, `e2e/coach.spec.ts` | | | | | | Not run | |
| C06 | 2 verified, 1 partial, 1 uncertain, 1 skip | 2/3 AI assessed, 1 unresolved, 1 skipped | auto · `speakingMetrics.test.ts` | | | | | | Not run | |
| C07 | Failed save, storage full, two-tab | Không Save giả, không xóa lịch sử | auto · `speakingAdapter.test.ts`, `e2e/speaking-history.spec.ts` | | | | | | Not run | |
| C08 | Legacy backup, future schema, ID collide, export one | Tương thích/reject, remap, không lộ audio/text | auto · `backup.test.ts`, `e2e/backup.spec.ts` | | | | | | Not run | |
| D01 | Tablet/phone dọc/ngang, 320px, zoom | Không tràn, đủ vùng chạm | auto · `e2e/coach.spec.ts` (390/320/820, Extra large); manual · iPad dọc/ngang | | | | | | Not run | |
| D02 | Keyboard, screen reader, reduced motion | Focus status, không chỉ màu, reduced motion | auto · `e2e/coach.spec.ts`; manual · VoiceOver iPad | | | | | | Not run | |
| D03 | Load xong, offline reload, inspect network/storage | Inference local hoặc fallback; không upload | auto · `e2e/offline.spec.ts`, `e2e/coach-release.spec.ts`; manual · iPad chế độ máy bay | | | | | | Not run | |
| D04 | Không có en-GB/local English voice | Text/parent, không cloud TTS | auto · `e2e/coach.spec.ts` (stub voices); manual | | | | | | Not run | |
| D05 | 20 thẻ, đổi model, tắt AI, cache eviction | Không treo, dừng tài nguyên, dữ liệu giữ | auto · `e2e/coach-release.spec.ts`; manual · iPad 20 thẻ | | | | | | Not run | |
| D06 | Child completes a 5–8 card session | Tự dùng nút, feedback rõ, có result | manual · bé trên iPad | | | | | | Not run | |
| D07 | Garden 9 thẻ + Science entry + Resume | Một nguồn lịch sử, đúng context/route | auto · `e2e/coach.spec.ts`; manual · iPad | | | | | | Not run | |

## 2. Chỉ tiêu trước pilot (§11.1)

| Hạng mục | Target | Cách đo | Tổng hợp (auto-synthetic) | Giọng thật (manual) | Quyết định |
|---|---|---|---|---|---|
| Coverage | 100% item có phân loại; 15/15 PC, 207/207 PW | `coverage.test.ts` | | — | |
| Rule correctness | 100% fixture đúng, 0 false pass phủ định/slot | `evaluate.test.ts` | | — | |
| Auto-verify precision | ≥ 95% (scope answer, held-out) | bench held-out + bộ chấm | | | |
| False rejection | ≤ 5% | như trên | | | |
| Automatic decision coverage | ≥ 80% audio tốt nhóm đóng | như trên, theo nhóm | | | |
| Silence/garbage | 0 verified | bộ im lặng/ồn/adversarial | | | |
| Warm latency | median ≤ 2 s, P95 ≤ 5 s (audio 3–8 s), tối đa 15 s + Cancel | bench + iPad | | | |
| 20 thẻ liên tiếp | Không crash/rò/nhân worker | `coach-release.spec.ts` + iPad | | | |
| Privacy | Không request mang dữ liệu bé, không lưu âm, không lưu transcript mặc định | `coach-release.spec.ts` + kiểm tay | | | |
| Data integrity | 0 leak hồ sơ, 0 thưởng đôi, 0 mất dữ liệu cũ | C01–C08 | | | |
| Offline | Mở lại offline, ≥ 3 thẻ AI + fallback | `offline.spec.ts` + iPad máy bay | | | |
| Accessibility | ≥ 48 px, bàn phím, dọc không tràn, giảm chuyển động, English | D01/D02 | | | |

## 3. Định nghĩa hoàn tất MVP (§12)

| Mục | Trạng thái | Evidence |
|---|---|---|
| Mapping với source thật chốt; không đổi học liệu/tài liệu Phase 1–5 (checksum `release-check`) | | |
| Mọi item Speaking có mode + sourceRef, 320 baseline đối chiếu (320 item, P4R-05 thêm ở 6.0); auto chỉ cho tập nghiệm thu | | |
| Luồng thật record → transcribe → evaluate → feedback → save theo hồ sơ; không mock transcript trong release | | |
| Regression: manual mode, ba đề, Garden Quest, export/import, lịch ôn, Parent Hub | | |
| Privacy, integrity, audio lifecycle đạt; không blocker/critical; không major trên phạm vi bật | | |
| Benchmark + pilot có số thật, mẫu số, giới hạn thiết bị/rubric; thẻ chưa đạt có fallback | | |
| Tài liệu version/manifest, inventory, test report, hướng dẫn phụ huynh English; không tuyên bố chấm phát âm | | |

## 4. Thiết kế

| Mục | Trạng thái | Evidence |
|---|---|---|
| Mọi ID của `openspec/changes/archive/2026-12-20-p6-coach-ui-games/design-inventory.md` có cột "Đã kiểm" | | |
| `npm run compare -- p6-* --mobile --probe`: preview khớp 1:1; thật chỉ khác ở L1–L16 | | |
| Chủ dự án duyệt lệch L1–L16 | | |

## 5. Pilot gia đình và rollout (§9 6.7, §12 Rollout)

| Bước | Trạng thái | Ghi chú |
|---|---|---|
| 1. `policy.json` `enabled: true`, consent Off mọi hồ sơ, deploy + `deploy.sh --check` PASS | | |
| 2. Bật cho một hồ sơ, model đã benchmark, Speak together giữ | | |
| 3. Pilot 3–7 ngày (`pilot-log.md`) | | |
| 4. Sửa blocker/critical, cập nhật policy/manifest, release note | | |
| 5. Thử rollback: `enabled: false` → CTA AI biến mất, dữ liệu còn; bật lại → báo cáo như trước | | |
