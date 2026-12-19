# Proposal

## Why

Sau khi chọn hồ sơ, app hiện một trang dài xếp chồng Today, 4 trò Discovery Garden, Garden Quest, Practice Garden và ba đề — trong khi thiết kế đã duyệt là Home của PHASE-5 (thẻ TODAY, thẻ MY GARDEN, ba ô "Learn / Garden Quest / Practice Tests") dẫn tới các màn chính của PHASE-1..4 (màn 4 trò, Practice Garden, chọn đề, bản đồ phiêu lưu). Màn chào thiếu cáo và cảnh nền; bản đồ Garden Quest là danh sách nút. Xem `../archive/2026-12-19-p5-visual-theme/audit.md` mục 2 (S01–S09), 6, 8.

Change 2/3 sửa giao diện. Phụ thuộc `p5-visual-theme` (token, trạng thái, tranh, `Backdrop`, công cụ so ảnh) — archive trước khi áp. Áp trước `p5-backup-restore`, `p5-device-offline`, `p5-release-gate`. Ước lượng 20–26 giờ.

## What Changes

- **Đầu trang** theo PHASE-5: logo là nút về Home, nút loa, "For parents" luôn có, nút người chơi.
- **Màn chào / chọn người chơi** theo PHASE-1: cáo cầm bản đồ, chữ "Let’s learn and explore!", thẻ đăng nhập, dấu ✓ trên buddy đã chọn.
- **Home** (màn chính mới, thay trang dài) theo PHASE-5: thẻ TODAY ("Hello, {name}!", việc chính của khối Today, kế hoạch hôm nay, "On my own"/"With a grown-up"), thẻ MY GARDEN (hạt, hoa, sticker, mở My garden), "CHOOSE AN ACTIVITY · What shall we do?" với ba ô.
- **Màn khu vực**: Learn → Practice Garden theo PHASE-3 (tab có icon, "Try this first", chip chủ đề, thẻ bài có bìa, banner "Discovery Garden" và "Continue"); Discovery Garden theo PHASE-1 home (4 thẻ trò có icon vẽ); Practice Tests → màn chọn đề theo PHASE-2 home (thẻ có tranh bìa, "Get ready"); Garden Quest → bản đồ phiêu lưu theo PHASE-4 home (bản đồ minh hoạ, 7 điểm, thẻ chặng tiếp theo, thẻ My garden, "How to play").
- **Điều hướng**: nút "Home" trong bài về màn khu vực của bài (như prototype); logo về Home. **BREAKING (giao diện)**: khối Practice tests, Garden Quest, Practice Garden rời khỏi màn chính; locator e2e cập nhật, không bỏ assertion.
- Bìa bài luyện theo prototype: `src/content/practice/covers.json` (52 bài; 2 ảnh mới `b24`, `b28`).
- Không đổi lưu trữ, chấm điểm, bản ghi, quy tắc Today; chữ đã có trong spec giữ nguyên.

## Capabilities

### New Capabilities
- `app-shell`: đầu trang, màn Home, ba ô hoạt động, màn Practice tests, quy tắc nút "Home" và logo, bố cục điện thoại của các màn chính.

### Modified Capabilities
- `attempt-session`: "Màn Garden" chỉ còn là màn Discovery Garden (mở từ Learn); các khối khác chuyển sang Home và màn khu vực; ghi rõ nghĩa "Garden" ở các spec khác.
- `player-profiles`: "Lối vào cho phụ huynh" — nút "For parents" ở đầu trang thay vì trong khối Today.
- `garden-quest`: "Bản đồ Garden Quest" — bản đồ minh hoạ, thẻ chặng và thẻ My garden, phần đầu màn chỉ "My results" và "Home".
- `practice-round`: "Màn Practice Garden" — lời chào, banner Discovery Garden, tab có icon, "Try this first", chip chủ đề, bìa bài theo thiết kế.

## Impact

- Mã: `src/App.tsx` (màn `garden` = Home, thêm `discovery`, `tests`; đích nút Home), `src/screens/Home.tsx` (mới, thay phần lớn `Garden.tsx`), `src/screens/Garden.tsx` (chỉ còn Discovery Garden), `src/screens/Tests.tsx` (mới), `src/screens/Today.tsx`, `src/screens/Welcome.tsx`, `src/screens/Practice.tsx` (`PracticeGarden`), `src/screens/Quest.tsx`, `src/styles.css`, `src/content/practice/covers.json` + `src/content/practice.ts` (đọc bìa), `src/content/content.test.ts` (bìa tính là tệp dùng), `scripts/extract-phase3-assets.mjs` (thêm bìa), `public/content/practice/` (+2 ảnh, ≈ 197 KB), `scripts/compare-screens.mjs` (thêm màn), mọi `e2e/*.spec.ts` dùng màn chính.
- Không thêm phụ thuộc. Riêng tư: chỉ thêm 2 ảnh minh hoạ thẻ bài (không chứa đáp án, không phải tài liệu nguồn), vẫn public + noindex.
- `p5-backup-restore`, `p5-device-offline`, `p5-release-gate`: thêm ghi chú điều hướng vào tasks (Discovery Garden mở qua Learn).
