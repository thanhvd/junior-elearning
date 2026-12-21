# Design

## Context

Xem proposal.md, quyết định chung trong design của `mt37-compiler` (1–18) và D1–D6 + UI inventory của `mt37-pack3` (`openspec/changes/archive/2026-12-21-mt37-pack3/design.md`, gồm mục "Verify": `released`/`shownPacks`, bundle, bài học pipeline). Mọi pipeline (compiler, `scripts/mock-art.ts`, `tools/mock-audio/`, review sheet, registry, panel, oral) đã có; change này lặp nội dung cho bộ 4–7 và làm tích hợp.

Code đã đọc:
- `src/screens/DeviceCheck.tsx`: `RECORDINGS = [mockTest1, mockTest2].flatMap(...)` (label "Mock Test N · Task k"), `lengths` tải metadata mọi bản khi mở mục.
- `src/offline.ts` `saveForOffline` lặp nhóm `content` của `asset-manifest.json` → tài nguyên mới vào tự động nếu là literal trong JSON (build-offline quét).
- `src/backup.ts` `recordOk`/`remap`: draft/attempt chung theo hình dạng, không theo testId → kỳ vọng không cần sửa, chỉ cần test.
- `src/App.tsx` `contentOf(id)` không xét `contentVersion`.

## Goals / Non-Goals

**Goals:** bộ 4–7 đã review; 14 track trên Device check; offline/backup/Hub/Today đúng; khoá phiên bản.

**Non-Goals:** sign-off, pilot trẻ, merge main.

## Decisions

### D1. Năm checkpoint mỗi bộ
allocate (fact + blueprint) → author (cảnh SVG + kịch bản + track) → compile (`npm run mock-tests -- --pack mN`) → review 100 % (`review-mN.md`) → freeze (fact approved bởi reviewer ở cổng owner; trước đó `status: draft` và bộ chưa `released` nếu owner chưa duyệt — xem D5). Mỗi bộ commit riêng để verify dễ đọc.

### D2. Device check nhóm theo đề
`RECORDINGS` sinh từ `[mockTest1, mockTest2, ...packTests.filter(english)]`, nhóm theo Content; Mock Test 1/2 mở sẵn (giữ hành vi cũ), Mock Test 3–7 trong `<details>` thu gọn; `lengths` chỉ đo khi nhóm mở (`preload="metadata"` trên phần tử được tạo lúc mở). Nhãn "Mock Test N · Task k" giữ nguyên dạng.

### D3. Phiên bản
`packs.json` mỗi phần có `versions: ['m4-en-v1', …]`; `index.ts` giữ map `(testId, contentVersion) → Content`; `contentOf(id, version?)` của App: bản nháp/lượt mở bằng `draft.contentVersion`; lượt mới dùng bản cuối. Phiên bản không có → thông báo "This test was updated. Your answers are kept." + nút "Save a backup file" (dùng `Backup` sẵn có), không xoá/không ghi đè bản nháp. Trong change này chỉ có v1; test dùng fixture v2 giả trong Vitest/e2e.

### D4. Test phụ thuộc số lượng
`e2e/tests.spec.ts` (đếm thẻ), `e2e/device.spec.ts` (4 → 14 khối, có nhóm thu gọn): sửa có chủ đích, giữ mọi assertion hành vi đề gốc; số `expect(` không giảm.

### D5. Bộ chưa được owner duyệt
`released: false` trong `packs.json` ẩn thẻ khỏi danh mục nhưng nội dung vẫn được test. Bộ thiếu audio hợp lệ → "Reused listening" chỉ nội bộ (không bật `released`) theo fallback §4.1.

### D6. Compare
`mt37-tests-all` (5 thẻ), `mt37-device` (proto `hub-device` PHASE-5; app Device check với nhóm Mock Test 3–7 mở một nhóm), `mt37-stage-l1-m6` (proto `test-m1-listening`; app M6 L1); chạy lại `mt37-pack`, `mt37-oral`, `mt37-pack-results` với bộ 7.

## Risks / Trade-offs

- [Khối lượng nội dung lớn, agent tự review] → review sheet + đánh dấu mục cần mắt người cho cổng nội dung `mt37-release`; không tự duyệt fact (reviewer = owner).
- [Kích thước > 50 MiB] → đo manifest sau mỗi bộ; giảm kích thước SVG/MP3 trước khi giảm chất lượng.
- [Device check chậm với 14 track] → D2 chỉ tải khi mở.

## Migration Plan

Chỉ thêm testId và tài nguyên mới; backup cũ vẫn khôi phục. Rollback trước khi merge: bỏ commit trên `mt37`.
