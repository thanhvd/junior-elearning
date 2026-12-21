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

- K1. Try It Out (chặng 7 → chỉ chặng 7): thẻ chặng 6 cũng là `kind: 'oral'` nhưng là việc làm tay với người lớn, không phải nói; giữ khung chấm tay ở PracticeCard và My review list (`quest.stage !== 7`). Lỗi cũ tìm thấy: trước change này, với Coach bật, chặng 6 dựng `StageCoach` mà `toCard(taskId)` trả null → màn trống ngoài hộp "Finish stage?"; nay đã hết.
- K2. "Speak together" trong hộp chọn vòng của deck Speaking vẫn mở vòng Phase 3 (bản ghi practice, không phải khu Coach), nhưng thẻ nói của vòng đó mở bằng thẻ Coach như mọi vòng khác (D1); trong thẻ, "Speak together" / "I have spoken" và nút chuyển A4 cho đường tay. `e2e/coach.spec.ts` cập nhật theo.
- K3. P1-01 trong deck và chặng 7: thẻ Coach ở chế độ Speak together (như chặng 7 trước nay), không bao giờ "Tap to speak". Riêng tư theo bank bắt M3.O1.
- K4. Mock oral: `commit` của Coach trả `{ ok: true, revision: '' }` mà không ghi; PracticeCard không `act ai`; số micro được bật vẫn đúng một lần mỗi lần chạm. U18 (`e2e/mock-packs.spec.ts`) đổi: thẻ thi có thẻ Coach, chấm tay sau "I have spoken"; không khoá `speak:`.
- K5. My review list: thẻ Coach một thẻ ("Card 1 of 1"), `onSkip`/`onExit` = về danh sách, không "Finish stage"; lần nói ghi `speak:` với `roundId` = lượt quest nguồn.
- K6. Speaking report: `cardRows(rounds, drafts, records)` lọc `quest` + `practice` có `ai`; hàng practice tiêu đề = tên bài.
- K7. Bundle: entry gzip 161.74 → 162.00 kB (+0.26 kB), CSS không đổi (15.96 kB); code Coach vẫn trong chunk lazy `Coach-*.js`. Mốc "+10 kB so với 6.0" đã vượt từ trước change này do Mock Tests 3–7 (177.70 kB trước, 177.96 kB sau, mốc 6.0 = 164.71 kB): ghi lại, không tách thêm.
- K8. So ảnh (`p6-in-round-real`, `p6-in-round-check-real`, `p6-in-exam-real`, build scratch `VITE_COACH=1 VITE_COACH_FAKE=1` :4174): style giống prototype/chặng 7; chỉ khác bề rộng (main của màn play hẹp hơn 8 px), chữ tag, và `.option` cao ≥ 48 px (lệch có sẵn của `-real`).

## Lệch so với design (owner đã duyệt cả 4, 21/12/2026)

- Đổi yêu cầu đã duyệt U18 / mock-oral-assessment "Không micro": phần Speaking Mock Test 3–7 nay có thẻ Coach nghe trong bộ nhớ (owner 2026-12-21).
- K2: vòng "Speak together" của deck Speaking không còn "Phase 3 không đổi" khi Coach bật: thẻ nói mở bằng thẻ Coach.
- D3: vòng trộn thẻ đóng: thẻ Coach đếm "Card n of m" trên thẻ nói, khác số "Card i/n" của khung Phase 3.
- Thẻ English/Science/Mock trong danh sách "Your cards" dùng emoji 🏅 (mặc định `gameOfItem`), không có trò riêng.

## Verify (2026-12-21)

- Lỗi tìm thấy và đã sửa (`7dbb15a`): bàn phím mất focus quanh thẻ Coach. Sau "Next →" của thẻ Coach (hoặc Skip, hoặc chọn thẻ trong "Your cards") nút đang focus biến mất và focus rơi về `body`: ở vòng Practice và My review list (lần về khung chấm tay) không còn heading nào nhận focus; thẻ Coach mở ra cũng không có gì được focus. Nay: `PracticeCard` chạy lại hiệu ứng focus heading khi thẻ chuyển từ Coach sang tay (`coachNow`), `ReviewItem` focus heading khi `coachMode` đổi, `CoachCard` (Play) focus "Listen to the question" khi mở mà không có gì đang focus (không bao giờ focus nút micro). Lỗi có sẵn từ chặng 7, change này đưa nó tới mọi thẻ nói. Kiểm: `e2e/coach-every-card-verify.spec.ts`.
- Đã dò thêm, không lỗi: vòng trộn S2C (Back, chọn thẻ, Skip từ thẻ cuối về thẻ chưa xong, bản ghi giữ thẻ đóng và thẻ nói riêng, `speak:` dưới `attemptId` của vòng), Save & exit không có "Finish stage" ở vòng thường, phần Speaking Mock Test 3 mở lại (thẻ Coach lại, mức chấm giữ, không `ai`, không khoá `speak:`, không "Show an example"), Try It Out chặng 6 với Coach bật (thẻ tay), lượt ôn ghi một lần và bản ghi quest nguồn không đổi, `?coach=0`, URL đối tượng của "Hear myself" được thu hồi khi rời thẻ, micro chưa bao giờ trước khi chạm, 390×844 / 360×740 / Extra large / reduced motion trên Chromium và WebKit. Chỉ M3.O1 có bank riêng tư (P1-01); O1 của M4–M7 không hỏi tên thật.
- Giữ nguyên K1–K8 (K1, K3 do luật cứng/không phải thẻ nói; không quyết định "bỏ ra" nào cần đảo).
- Ghi chú cho owner: "Tap to speak" chỉ hiện khi Coach dùng được cho người chơi (flag ∧ người lớn bật trong Parent Hub · Local Speaking Coach ∧ trình duyệt ∧ model đã tải). Hồ sơ chưa bật hoặc chưa tải model vẫn thấy thẻ tay "No recording" (luật cứng Microphone). Thẻ English/Science nói với Coach luôn là "Parent check" và vào danh sách "Needs a check" của Parent Hub cho tới khi người lớn chấm trong Speaking report (D8, đúng nghĩa).
- So ảnh (build scratch `VITE_COACH=1 VITE_COACH_FAKE=1` :4174, `--probe`, 1280 + mobile): `p6-in-round-real`, `p6-in-round-check-real`, `p6-in-exam-real`, `p6-ready-real`, `p6-parent-check-real` giống chặng 7 (chỉ bề rộng/chiều cao, chữ tag, `.option` ≥ 48 px như K8); thẻ tay `practice-speak`, `practice-speak-example`, `mt37-oral`, `mt37-oral-rated` không đổi (code thẻ tay và CSS không đổi; khác biệt là các lệch có sẵn).
