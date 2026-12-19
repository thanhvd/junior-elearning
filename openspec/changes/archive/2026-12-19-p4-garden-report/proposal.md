# Proposal

## Why

Sau ba change trước, bé chơi được hành trình và sửa được lỗi, nhưng chưa thấy phần thưởng của mình và bố mẹ chưa có một chỗ trả lời "bé tới đâu, tiến bộ ở đâu, cần làm gì tiếp". PHASE-4 §7 yêu cầu hạt (chốt chặng có làm), hoa (tự sửa lỗi), sticker (đủ 7 chặng có hạt), khu vườn bảy luống, báo cáo theo chặng với bốn lượt gần nhất, số đã thử / thành thạo / cần ôn, và đi thẳng tới phiếu nguồn; rồi nghiệm thu F01–F16 và phát hành (mốc 4.6–4.7).

Change cuối của Phase 4. Phụ thuộc `p4-quest-generator`, `p4-quest-play`, `p4-review-queue` (archive theo thứ tự trước khi áp). Ước lượng 13–18 giờ.

## What Changes

- Phần thưởng tính lại từ bản ghi, không lưu riêng: một hạt cho mỗi chặng đã chốt có ít nhất một ý trả lời hoặc thẻ có tham gia (Not assessed tính là có tham gia); hoa = số mã thưởng hoa khác nhau trong lượt ôn; sticker cho hành trình chốt đủ 7 chặng đều có hạt. Tải lại hay mở lịch sử không cộng thêm; thưởng không ảnh hưởng điểm.
- "+1 seed" trên kết quả chặng có hạt; "Quest complete!" kèm sticker khi đủ.
- Màn "My garden": bảy luống theo bảy chặng (số hạt mỗi luống), số hoa, sticker; chạm luống mở chặng liên quan; không xếp hạng, không mất thưởng, hoạt ảnh ngắn tắt được theo cài đặt giảm chuyển động.
- Màn "Report" cho bố mẹ: theo từng chặng, tối đa bốn hành trình gần nhất (ngày, điểm hoặc số đã đánh giá), số mục đã thử / Mastered / cần ôn, Speaking và Try It Out tách On my own, Not assessed, Skipped; nhãn "Review" cho Science lặp lại; "All game types tried" tách với số mục đã được hỏi trực tiếp; chạm một lượt mở kết quả chặng nguồn.
- Nghiệm thu F01–F16 và bộ kiểm §10.1 (`acceptance.md`), cập nhật `CLAUDE.md` (Status, Privacy: Phase 4 không thêm tranh/MP3), deploy thủ công từ server.

## Capabilities

### New Capabilities
- `quest-rewards`: hạt, hoa, sticker tính lại từ bản ghi và màn My garden.
- `parent-report`: màn Report theo chặng cho bố mẹ, liên kết tới kết quả nguồn, phân biệt thử đủ dạng với số mục đã hỏi.

### Modified Capabilities
- Không có. "+1 seed" trên kết quả chặng và lối vào hai màn mới được đặc tả trong hai capability mới; bản đồ và kết quả chặng giữ yêu cầu của `garden-quest`/`results-history`.

## Impact

- Mã: `src/rewards.ts` + test (mới, `gardenOf`), `src/report.ts` + test (mới, `questReport`), `src/screens/MyGarden.tsx`, `src/screens/Report.tsx` (mới), `src/screens/Quest.tsx` (nút My garden, Report), `src/screens/Results.tsx`/`Practice.tsx` ("+1 seed" cho chặng quest), `src/App.tsx`, `e2e/garden.spec.ts` (mới), `openspec/changes/p4-garden-report/acceptance.md`, `CLAUDE.md`.
- Không thêm phụ thuộc, không thêm khóa lưu trữ (`…:progress` tiếp tục bỏ trống: mọi số tính lại từ bản ghi).
- Ngoài phạm vi: bộ lọc báo cáo theo nguồn/kỹ năng/ngày, danh sách mọi mục bắt buộc chưa gặp, sticker theo chủ đề có hình riêng, sao lưu/khôi phục (Phase 5).
