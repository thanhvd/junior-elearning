# Proposal

## Why

Sau Phase 4, màn chính (Garden) là một danh sách dài bốn khối, bé phải tự đoán nên làm gì; bố mẹ phải đi qua bản đồ quest (5 nút, xuống dòng trên điện thoại) để tới Report, và không có chỗ chung để xem tiến độ, kết quả, danh sách ôn hay chỉnh cỡ chữ. PHASE-5 §2, §4 và mốc 5.0–5.2 yêu cầu một điểm vào duy nhất có đúng một việc nên làm tiếp, một kế hoạch ngắn 5 bước dựa trên bằng chứng đã lưu, và Parent Hub có cổng chống bấm nhầm.

Change đầu của Phase 5. Phụ thuộc bốn phase đã archive. Ước lượng 14–20 giờ.

## What Changes

- Khối **Today** ở đầu màn Garden (màn chính sau khi chọn hồ sơ): đúng một nút chính theo thứ tự ưu tiên PHASE-5 §4.1 — "Continue test" (đề tính giờ đang chạy, kèm phút còn lại) → "Continue" (bài dở sửa gần nhất, kèm "See all" liệt kê mọi bài dở) → "Start today’s plan" → "All done for today!" (không nút chính, bé tự chọn khối bên dưới). Không tự mở bài, không phát âm thanh, không đếm chuỗi ngày.
- **Today’s plan**: tối đa 5 bước, mỗi bước là một lối vào hoạt động sẵn có (thẻ Try again, lượt luyện có thẻ cần luyện, lượt chưa gặp, thẻ Memory check đến hạn, lượt nói khi chơi cùng bố mẹ), không lặp mục, kèm lý do bằng chữ. Chọn "On my own" (mặc định) hoặc "With a grown-up"; "On my own" loại lượt có thẻ nói/thẻ đánh giá.
- **Parent Hub** mở bằng "For parents" (màn chào, danh sách người chơi, khối Today, menu người chơi) sau cổng phép nhân ngẫu nhiên; hỏi lại khi rời Hub hoặc đổi người chơi. Mục khi đã chọn hồ sơ: Overview, Results, Practice progress, Quest report, Review plan, Settings, About. Khi chưa chọn hồ sơ: Settings, About (các change sau thêm Backup, Device check).
- **Results** trong Hub dùng lại màn My results, thêm bộ lọc ngày "All time / Last 7 days / Today" (phần bộ lọc báo cáo còn thiếu từ Phase 4).
- **Settings** lưu theo trình duyệt (`hk1:v1:settings`): cỡ chữ Normal / Large / Extra large, giảm chuyển động (theo thiết bị / luôn giảm), âm hiệu ứng (nút loa ở đầu trang nay được nhớ).
- Bản đồ quest bỏ nút "My results" và "Report" (còn My review list, My garden, Garden); Report mở từ Parent Hub. "For parents" hộp thoại cũ chuyển thành mục About của Hub.

## Capabilities

### New Capabilities
- `today-plan`: khối Today, thứ tự chọn nút chính, kế hoạch ngắn 5 bước và chế độ tự chơi / cùng bố mẹ.
- `parent-hub`: cổng phụ huynh, các mục của Hub, bộ lọc ngày của Results, Review plan cho người lớn.
- `display-settings`: cỡ chữ, giảm chuyển động, âm hiệu ứng lưu theo trình duyệt và áp dụng toàn app.

### Modified Capabilities
- `attempt-session`: Màn Garden có thêm khối Today ở đầu.
- `player-profiles`: "For parents" mở cổng rồi Parent Hub thay cho hộp thoại hướng dẫn.
- `garden-quest`: bản đồ không còn bắt buộc nút "My results".
- `parent-report`: Report mở từ Parent Hub thay cho bản đồ.
- `results-history`: My results có thêm lối vào từ Parent Hub và bộ lọc ngày.
- `device-storage`: hợp đồng khóa thêm `hk1:v1:settings`.

## Impact

- Mã: `src/today.ts` + test (mới, hàm thuần), `src/settings.ts` + test (mới), `src/screens/Today.tsx`, `src/screens/ParentHub.tsx` (mới), `src/screens/Garden.tsx`, `src/screens/Quest.tsx`, `src/screens/Results.tsx` (bộ lọc ngày), `src/screens/Review.tsx` (mở thẳng một thẻ), `src/App.tsx`, `src/styles.css`, `e2e/today.spec.ts`, `e2e/hub.spec.ts` (mới), sửa locator e2e cũ nếu trùng tên nút.
- Không thêm phụ thuộc. Thêm một khóa `hk1:v1:settings` (không dữ liệu cá nhân). Không đổi bản ghi, điểm hay thưởng.
- Ngoài phạm vi: sao lưu/khôi phục (`p5-backup-restore`), Device check, offline, nhật ký lỗi (`p5-device-offline`), Family trial trong app và release gate (`p5-release-gate`), bản in báo cáo, dữ liệu mẫu "Add sample progress" của prototype.
