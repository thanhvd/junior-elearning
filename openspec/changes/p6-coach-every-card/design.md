# Design

## Context

Xem proposal.md (Why). Hiện trạng: `PracticeCard` (`src/screens/Practice.tsx`) có chế độ Coach/chấm tay theo thẻ (A4 của `2026-12-20-p6-coach-ui-games`), nhưng `coachHere` đòi `quest`; App chỉ truyền `coach` khi `draft.quest && coachOn` và dựng `StageCoach` (`src/screens/Coach.tsx`) với các thẻ của chặng. `toCard` (`src/speaking/game/games.ts`) tra item trong mọi lesson (cả English/Science) nhưng không biết thẻ của Mock Test 3–7 (`M3.O1`…). `RUBRICS` chỉ có 320 item Speaking; `CoachController.tap()` đã có nhánh không rubric: thu âm, kiểm tiếng, rồi `parent-required` `NO_RUBRIC`, không gọi nhận dạng. Riêng tư P1-01 dựa vào `rubric.privatePrompt`. Mock oral (`'pack' in round`) là exam mode của `Spoken` (không "Show an example", mẫu chỉ hiện khi đã chấm). `Review.tsx` dựng `Spoken` cho thẻ nói của My review list.

## Goals / Non-Goals

**Goals:** một đường duy nhất (A4 của chặng 7) cho mọi thẻ nói; tái dùng `StageCoach`/`CoachCard`/`CoachController`/`speakingAdapter`; code Coach vẫn lazy.

**Non-Goals:** rubric mới cho English/Science/Mock; đổi khu Coach, games, Today, inventory 320; đổi chấm, mẫu số, phần thưởng; khoá storage mới.

## Decisions

### D1. Phạm vi (quyết định của commander)
Khi `useCoachOn` (flag ∧ consent ∧ trình duyệt ∧ model; không đổi) đúng, mọi nơi bé trả lời thẻ nói có Coach theo đúng mẫu chặng 7: vòng Practice cả ba khu, chặng 7, phần Speaking Mock Test 3–7, My review list. Today mở vòng qua `openRound` → `PracticeCard`, nên được phủ luôn. Flag/consent/trình duyệt tắt: không nút, thẻ tay như cũ. Model chưa sẵn sàng: `coachOn` sai → thẻ tay như cũ (đúng hành vi chặng 7 hiện nay; trạng thái "getting ready" vẫn ở trong khu Coach và khi model mất giữa chừng).

### D2. Một slot chung, PracticeCard dựng danh sách thẻ nói
`StageCoachSlot` mang thêm `items` (thẻ nói của vòng theo thứ tự: id, tiêu đề, OralCard) và `exam`; `index` là vị trí trong danh sách thẻ nói; `onChoose(k)` đổi về chỉ số của vòng. Tiêu đề: heading của chặng/phần thi, hoặc tên bài. App chỉ còn `coach={coachOn ? (slot) => <StageCoach … slot={slot}/> : undefined}` cho mọi vòng. Thay thế đã cân nhắc: App tính danh sách như cũ (`contentOf(testId).cards`) — lệch chỉ số khi vòng trộn thẻ đóng, nên bỏ.

### D3. Vòng trộn thẻ đóng
Thẻ đóng giữ khung Phase 3; thẻ Coach chỉ đếm/liệt kê thẻ nói ("Card 1 of 2"). Đơn giản và không vẽ thẻ đóng trong khung P6.

### D4. Thẻ ngoài kho: `toCard(id, title, fallback?)`
`toCard` thử kho như cũ (kể cả id ghép "P2C-03+P2N-07" của chặng 7), rồi mới dùng OralCard dự phòng. Inventory, baseline 320, games, coverage không đổi (không ai gọi với dự phòng ngoài slot).

### D5. Thẻ ngoài rubric = manual, không nhận dạng
Không rubric → nhánh `NO_RUBRIC` sẵn có: thu âm trong bộ nhớ (Hear myself), kiểm tiếng, kết quả "Parent check", không gọi Whisper, không "I heard", không `speak-text:`. Không viết rubric mới, không đưa đáp án vào model.

### D6. Riêng tư theo id và bank
`CoachController.aiAllowed` coi thẻ là riêng tư khi rubric có `privatePrompt` HOẶC id/bank của item nằm trong `PRIVATE_PROMPTS` (P1-01): M3.O1 (bank `P1-01`) chỉ "Speak together", không "Tap to speak". P1-01 trong deck: như chặng 7 hiện nay (thẻ Coach ở chế độ Speak together).

### D7. Mock Test 3–7 Speaking: nghe mà không lưu
Exam: `commit` không ghi gì (`{ ok: true }`), PracticeCard không ghi `ai` vào log thẻ (chỉ chuyển sang khung chấm tay). Do đó không có khoá `speak:` nào của phần oral, không hàng báo cáo, không ảnh hưởng Speaking report, sticker, Today, speaking review; bằng chứng item và progress vẫn bỏ qua phần này như trước. `CoachCard` nhận `exam`: ẩn "Show an example"/khối mẫu, nút dưới ghi "Finish speaking" thay "Finish stage". Phụ huynh vẫn chấm, chấm quyết định kết quả.

### D8. Speaking report
`cardRows` nhận bản ghi `quest` và `practice` có `ai` trên thẻ: tiêu đề hàng là heading chặng (quest) hoặc tên bài (practice); deck lọc qua `deckOf` sẵn có (EV1, S1A…). Báo cáo không có mẫu số 320; "Attempted speaking cards" đếm cả thẻ nói English/Science đã nói (đúng nghĩa). Coverage rubric (`coverage.test.ts`) không đổi.

### D9. My review list
`ReviewList`/`ReviewItem` nhận `coach?` cùng slot (một thẻ, `onChoose` bỏ qua, không "Finish stage"); lần nói ghi `speak:` với `roundId` = lượt quest nguồn. Lượt ôn chỉ ghi mức người lớn chấm.

### D10. "No recording"
Giữ trên thẻ tay (chữ của PHASE-3); chỉ khi ở chế độ Coach thẻ P6 thay khung, như chặng 7.

### D11. Bundle
Chỉ thêm vài dòng vào entry (slot, mode); `StageCoach` vẫn lazy qua `Suspense`. Nếu budget entry vượt, ghi số đo và quyết định ở dưới.

## Risks / Trade-offs

- [Vòng trộn: số thẻ trên thẻ Coach khác số của vòng] → chấp nhận (D3), ghi ở mục lệch.
- [Thẻ English/Science "Parent check" làm danh sách "Needs a check" của Speaking report dài hơn] → đúng nghĩa: người lớn cần nghe; không đổi mẫu số.
- [Mock oral: Coach thu âm trong khi thi] → chỉ trong bộ nhớ, không gửi, không lưu, không mẫu; phụ huynh chấm.

## Migration Plan

Không dữ liệu mới. Rollback = revert commit, hoặc `enabled: false` trong `policy.json` như trước.

## Quyết định khi áp

(điền khi áp)

## Lệch so với design (cần owner duyệt)

(điền khi áp)
