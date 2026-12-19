# Proposal

## Why

Có thu âm (6.2), nhận dạng cục bộ (6.3) và bộ chấm (6.4), bé vẫn chưa có chỗ để nói. PHASE-6 §3 mô tả trải nghiệm: Speaking home với các trò, thẻ có một hành động chính mỗi trạng thái (Ready → Listening → Checking → Feedback), phản hồi English cụ thể, nghe lại giọng mình, nghe mẫu, thử lại, Next, Save & exit, tóm tắt vòng, và mọi lỗi đều có đường sang Speak together. `docs/PHASE-6.html` là **thiết kế đã duyệt** của các màn này. Chủ dự án yêu cầu "implement chính xác như design, không tự ý bỏ gì": change này giữ một **design inventory** đầy đủ (`design-inventory.md`, 27 trạng thái, 128 phần tử/hành vi, ảnh trong `design-shots/`) và xây từng mục. Mốc 6.5 (§9), ca D06, D07, C05.

Change 6/9. Phụ thuộc `p6-local-inference` (Setup, worker, `.p6`), `p6-coverage-evaluation` (rubric, bộ chấm, catalog). Ước lượng 8–12 giờ (§9) + 6–8 giờ cho độ khớp thiết kế và chế độ preview.

## What Changes

- **Khu Speaking Coach** (màn mới, nền `.p6`): thanh nav "Speaking · Play · For parents · Setup" (inventory G02); **Speaking home** (H01–H12): "Let’s talk, {name}!", "⚙ Speaking setup", khối "Continue speaking", 5 ô trò của prototype + ô "Talk to Me" (§3.5), lối "All 27 speaking decks".
- **Thẻ Coach** (P01–P44) trên engine thật: Ready (AI / Speak together / chưa sẵn), Listening (sóng theo mức micro, đồng hồ đếm lên), Checking, Feedback cho đủ trạng thái (Verified, Keep practising, Try again, Needs a check, Parent check, Audio issue), "Hear myself", "Show an example"/"Hide example" + "Listen to the example", "Try again", "Next →", "Speak together", "Save & exit", "Skip card", dòng trạng thái, aside danh sách thẻ + ghi chú phát âm. Bộ điều khiển `coachController` (máy trạng thái theo thẻ/vòng, epoch, cờ hỗ trợ, tối đa 3 lần tự động liên tiếp rồi gợi ý nghe mẫu/nói cùng người lớn).
- **Round finished** (S1–S6) với cách đếm §6.3.
- **Coach preview** (UI-D1): dựng lại prototype nguyên văn (thanh báo "Design preview", footer, chọn người chơi demo, "Review controls" + "Example response", chữ "simulated", setup demo, báo cáo demo) — không micro, không model, không ghi gì; mở từ Setup. Dùng để phụ huynh xem trước và để so ảnh với prototype.
- **6 trò** từ deck có sẵn (§3.5): Picture Detective, Colours & Numbers, Repeat After Me, Little Scientist, Speaking Challenge (9 thẻ Garden Quest), Talk to Me; vòng 5–8 thẻ; câu nhiều phần là các lượt nói ngắn trong một item, một kết quả của thẻ; role-play theo lượt đã duyệt.
- **Lối vào** (§3.1): Learn → Speaking: nút "Speak with Little Explorer" / "Speak together" ở mỗi deck; Science → Speak Like a Scientist: "Speak with AI"; Home/Today: "Continue speaking" / "Review speaking" từ phiên thật; Garden Quest chặng Speaking: thẻ Coach cho 9 thẻ, chuyển tay/AI giữa thẻ. Flag hay consent tắt → không CTA AI nào.
- **Lỗi và fallback** (§3.4, §6.5): không micro, từ chối quyền, model thiếu/lỗi, thiếu bộ nhớ, trình duyệt không hỗ trợ, không giọng English cục bộ — mỗi màn có đường quay lại và Speak together.
- **Lưu**: mỗi lần nói `…:speak:{attemptId}` (ghi một lần), vòng dở `…:draft:speak-{roundId}`, bản ghi vòng khi xong; Save & exit và mở lại về Ready của thẻ đang làm (không khôi phục âm).
- **So ảnh**: thêm các màn `p6-*` vào `scripts/compare-screens.mjs` (trỏ trạng thái của `docs/PHASE-6.html`).

## Capabilities

### New Capabilities
- `speaking-coach`: khu Speaking Coach, thẻ Coach và các trạng thái, trò, tóm tắt vòng, preview, lỗi/fallback, lưu và tiếp tục.

### Modified Capabilities
- `practice-round`: deck Speaking có hai chế độ "Speak with Little Explorer" / "Speak together".
- `garden-quest`: thẻ Speaking của chặng có thể dùng Coach, kết quả AI không đổi điểm chặng.
- `today-plan`: CTA "Continue speaking" / "Review speaking" khi Coach bật.
- `visual-theme`: thành phần `.p6` cho màn Coach theo PHASE-6.html.

## Impact

- Mã mới: `src/screens/Coach.tsx` (home + nav), `src/screens/CoachCard.tsx`, `src/screens/CoachSummary.tsx`, `src/screens/CoachPreview.tsx`, `src/speaking/game/coachController.ts`, `src/speaking/game/games.ts`, `src/speaking/storage/speakingAdapter.ts` (hoàn thiện commit/draft), `src/speaking/testSeam.ts` (chỉ dev/e2e), test vitest tương ứng, `e2e/coach.spec.ts`, `e2e/coach-preview.spec.ts`.
- Sửa: `src/App.tsx` (màn mới), `src/screens/Practice.tsx` (nút chế độ), `src/screens/Home.tsx`/`Today.tsx`/`src/today.ts` (CTA), `src/screens/Stage.tsx`/`Quest.tsx` (thẻ Coach trong chặng), `src/styles.css` (`.p6` phần Coach), `scripts/compare-screens.mjs`, `CLAUDE.md`.
- Không dependency mới.
