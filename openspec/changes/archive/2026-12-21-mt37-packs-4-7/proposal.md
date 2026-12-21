# Proposal

## Why

Bộ 3 đã chốt định dạng, pipeline tranh/TTS và luồng sản phẩm. Change này là MT-4 + MT-5 của `docs/PLAN-MOCK-TESTS-3-7.md`: làm bốn bộ còn lại (4–7) theo cùng quy trình để đủ 390 ý + 45 thẻ và 10 track mới, rồi tích hợp với Device check (14 track), offline, backup, Today/Parent Hub và khoá phiên bản nội dung đã bắt đầu.

## What Changes

- **Bộ 4–7:** fact, cảnh, tranh (`scripts/mock-art.ts`), 8 track TTS (`tools/mock-audio/`), biên dịch 4 × (English 48 + Science 30 + oral 9), review 100 % từng bộ qua 5 checkpoint (allocate → author scenes/audio → compile → review → freeze); báo cáo novelty/coverage/asset cả 5 bộ, quét trùng giữa các bộ và với M1/M2/Mini Test.
- **Phát hành trong danh mục:** `packs.json` bật bộ 4–7; khu "New mock tests" hiện đủ 5 thẻ.
- **Device check:** khối bản nghe sinh từ mọi Content có audio (4 gốc + 10 mới), nhóm theo đề, bộ mới thu gọn mặc định, không tải metadata 14 track khi chưa mở.
- **Offline:** "Save for offline use" lưu mọi tranh/MP3 của 5 bộ theo hash; test mất mạng mở trọn đề và phát track.
- **Backup/restore:** draft, attempt các phần và lượt oral xuất/nhập đúng, không ghi đè; backup cũ vẫn khôi phục.
- **Parent Hub:** Overview/Results/Review plan hiện tên phần bộ đề đúng; Hub không mở đáp án của phần đang làm.
- **Phiên bản:** draft giữ contentVersion đã bắt đầu; sửa nội dung tạo v2 + thư mục tài nguyên mới, giữ v1 để resume/review; phiên bản thiếu → báo rõ, giữ draft để xuất, không đổi khoá/thứ tự.
- Cập nhật có chủ đích các test phụ thuộc số đề/track (`e2e/tests.spec.ts`, `e2e/device.spec.ts`), giữ assertion hành vi đề gốc.
- CLAUDE.md: Status, Privacy (kích thước/tệp thật của 5 bộ), Device check (14 recordings).
- Compare: `mt37-tests-all`, `mt37-device`, `mt37-stage-l1-m6` + lặp `mt37-*` của bộ 3 trên một bộ khác.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mock-pack-content`: đủ 5 bộ đã duyệt, khoá phiên bản đã bắt đầu, quét trùng giữa các bộ.
- `device-check`: bản nghe của mọi đề có audio, nhóm theo đề.
- `offline-app`: lưu offline gồm tài nguyên các bộ đề mới.
- `data-backup`: sao lưu/khôi phục phần và lượt oral của bộ đề mới.
- `parent-hub`: Hub hiện đúng các phần bộ đề mới.

## Impact

- Mã: `content-authoring/mock-tests/**`, `src/content/mock-tests/*.json`, `public/content/mock-tests/v1/m{4..7}/`, `src/content/index.ts`, `src/App.tsx` (`contentOf` theo version), `src/screens/DeviceCheck.tsx`, `src/backup.ts` (chỉ nếu test lộ lỗi), `src/screens/ParentHub.tsx`, `scripts/compare-screens.mjs`, `e2e/mock-packs.spec.ts`, `e2e/device.spec.ts`, `e2e/offline-prod.spec.ts`, `e2e/backup.spec.ts`, `e2e/hub.spec.ts`, `e2e/tests.spec.ts`.
- Tài nguyên public: tổng mới ≤ 50 MiB (mục tiêu ≈ 20–30 MiB). Không khoá lưu trữ mới, không dependency mới cho app.
- Ngoài phạm vi: sign-off, pilot, merge main (`mt37-release`).
