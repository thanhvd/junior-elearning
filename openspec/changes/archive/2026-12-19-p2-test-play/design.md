# Design

## Context

Sau `p2-test-content`: `tests: Content[]` (bốn bộ), dạng `choice`/`write`/`spell` nhiều ý có kiểu, hàm chấm, hành động bản nháp (`set`/`clear` cho choice, `type` cho write, thẻ có `itemId`), `upgradeDraft`, chữ dòng kết quả. Giao diện hiện tại chỉ biết một bộ: `App.tsx` import `discoveryGarden as content`, giữ một `draft`; `Garden` vẽ bốn thẻ chặng; `Stage` là khung một chặng (kicker, bộ chuyển câu, `Game`, "Back to garden", "Next"); `CheckAnswers` là nội dung `Dialog`; `Results`/`History` đọc bản ghi.

## Goals / Non-Goals

**Goals:**
- Một khung màn làm bài và một luồng soát/nộp cho cả bốn bộ.
- Đi trọn 121 ý chỉ bằng chạm và gõ, ở bốn khung hình kiểm thử.

**Non-Goals:**
- Không màn Get ready, không đồng hồ, không kiểm tra loa, không trình phát trọn bài (`p2-exam-conditions`). Bài nghe của ba đề tạm không có nút nghe.
- Không màn chọn đề riêng: khối Practice tests nằm trên Garden (D1).
- Không đổi màn kết quả ngoài nút chính theo đề (`p2-results-history` làm phần điểm theo phần và lịch sử).

## Decisions

### D1. Practice tests là một khối trên Garden

Garden giữ nguyên phần Discovery Garden và thêm khối "Practice tests" gồm ba thẻ `testbook` (tên, môn, "48 questions · 40 min or no timer" / "30 questions · No timer", hoặc "3/48 answered" + "Continue"). Thay thế: màn "Pick a test" riêng như nguyên mẫu. Không chọn vì phải đổi luồng chọn hồ sơ (spec `player-profiles` và mọi e2e đều vào Garden sau "Let’s go!"), trong khi Phase 5 sẽ thiết kế lại màn chính (Today). Nút "My results" đã ở đầu Garden.

### D2. Trạng thái App nhiều đề

```ts
const [drafts, setDrafts] = useState<Record<string, Draft>>({})   // testId -> bản nháp đang làm
const [testId, setTestId] = useState('discovery-garden')            // bộ đang mở ở Stage / Check
const content = tests.find(t => t.testId === testId)!
```

- `enter(p)`: với mỗi bộ, đọc `draftKey(p, testId)`, `upgradeDraft`, giữ nếu đang làm và chưa có bản ghi (`isSubmitted`). `leavePlayer` xóa `drafts`.
- `commit`, `act`, `openStage`, `finish`, `tryAgain` dùng `content` của `testId` hiện tại; `draftRef` thành ref tới bản nháp của bộ đang mở. Không đổi `submit()`/`saveAgain()`.
- `openTest(id)`: đặt `testId`; có bản nháp → mở `stageId`/`question` đã lưu; chưa có → `createDraft` rồi mở nhóm 1 câu 1 (change sau chen màn Get ready vào đây).
- Results: `hasDraft = !!drafts[record.testId]`; "Try again" tạo bản nháp của `record.testId` với `parentAttemptId`.

Thay thế: giữ một `draft` và đọc lại từ store khi đổi đề. Không chọn vì Garden cần tiến độ của cả ba đề cùng lúc.

### D3. Stage là khung chung

- Dòng đầu: Discovery Garden giữ "Game n of 4 · English"; đề thi thử "Mock Test 1 · Listening · Task 2" (`section` + vị trí trong `section`), kèm "x/N" của cả bài. Phân biệt bằng `content.testId === 'discovery-garden'`; không thêm trường. Thay thế: trường `kind` trong nội dung. Không chọn: một chỗ dùng, Phase 3 bỏ Discovery Garden.
- `questionCount(g)`: `label` là 1, còn lại là `items.length` (Spell của Discovery Garden có 1 ý nên vẫn 1).
- Dưới cùng: "Back" (câu trước, hoặc câu cuối của chặng trước; ở câu đầu bài thì về Garden), "All tasks" (mở Check), "Clear" chỉ cho `choice`/`write` (`clear` hoặc `type ''` cho ý đang mở), "Next" / "Next task" / "Check my work". "Home" ở dòng đầu thay "Back to garden".
- Dòng ví dụ `"Example · {g.example}"` khi có.
- Không đổi `useEffect(() => stopAudio, [g.id, q])` ở change này.

### D4. Ba thành phần tương tác (trong `games.tsx`)

- **Choice**: tranh của ý (`<img alt="Picture for question n">`, tối đa 50 vh) hoặc tranh nhóm qua `PictureBoard` không có vùng chạm (để có Zoom), `prompt`, các nút phương án (`aria-pressed`, ký hiệu check khi chọn; ✓/✗ có `aria-label` "Tick"/"Cross"). `unique`: tìm ý khác đang giữ phương án → nhãn phụ "Used in question n"; chạm thì không gọi `act`, hiện dòng trạng thái `aria-live` "That answer is in question n." và nút "Go to question n" (`go`). Nhãn chữ cái A–F của M1.R6 đã nằm trong chuỗi phương án.
- **Write**: có `mask` → mẫu hiển thị từng ô ("b o _ t s"), câu "Type only the missing letters.", `<input>` với `maxLength` = số chỗ trống, `aria-label="Missing letters"`; không `mask` → ngân hàng từ hiện như các nhãn tĩnh (không phải nút), `<input aria-label="Your word">`. Cả hai: `autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete="off"`, `onInput` → `act({type:'type', …})` (giá trị đã lọc từ bản nháp quay lại ô nhập), `onFocus` → `scrollIntoView({block:'center'})`.
- **Spell** nhiều ý: thành phần Phase 1 nhận `item` thay cho nhóm; hàng ô dựng từ hàm ghép thẻ (ô cố định cho ký tự không phải chữ ở `letters`; `words` hiện câu đang ghép và các thẻ là chip rộng). "Start over" = `reset-tiles` của ý.
- **Match/Colour** cho đề: ví dụ không có vùng chạm thì chỉ hiện chip "Nick · Example" khóa (match) hoặc dòng ví dụ (colour); không vẽ dấu lên tranh. `ListenButton` chỉ hiện khi ý có `clip` (ba đề không có).

### D5. Soát bài và xác nhận

`CheckAnswers` thành màn soát bài chung: tiêu đề Dialog "Check your work", dòng `"{i+1}. {g.title}"` + `progress/items`, câu "N left. Tap a task to go back." / "All done! Ready to finish?", nút "Finish test" và "Back". "Finish test" đổi nội dung Dialog sang bước xác nhận ("Finish test?", câu D5 của spec, "Finish", "Go back"); "Finish" gọi `finish()` hiện có (khóa nút như cũ). Garden "Review my answers" và "All tasks" ở Stage mở cùng Dialog. Thay thế: giữ "Finish" một bước cho Discovery Garden. Không chọn vì hai luồng nộp; kịch bản e2e Phase 1 chỉ cần thêm một lần bấm "Finish".

### D6. Kiểm thử

- Playwright `e2e/tests.spec.ts`: §2 bước 3–5 (không đồng hồ: Alice → người E (váy đỏ); tô cặp red; d, u; Home; tạo Nắng; Mây Continue; c, k; Finish → 3/48, 45 skipped), bước 6 (M2.R3 ✗/✓), bước 7 (Science nhãn cây 4/30); đi trọn Science 30/30 và Mock 1 48/48 chỉ bằng giao diện (khóa viết lại trong test); T09, T10, T11, T12, T13, T14, T15, T20; bố cục ở 360 × 800, 390 × 844, 768 × 1024, 1366 × 768 cho một ý mỗi dạng mới (không cuộn ngang, nút chính trong màn hình, ô nhập trong vùng nhìn thấy khi focus); T22 bằng bàn phím cho một ý choice và một ý write.
- Sửa e2e Phase 1: bước nộp thêm "Finish test" → "Finish"; chữ "You skipped N questions…" thành "N left. Tap a task to go back."; "Back to garden" thành "Home"; Next ở câu cuối mở Check.

### D7. Quyết định khi làm (apply)

- Tranh tô màu không phải xe tải (M1.L2 đồ vật) đánh số "Thing n" (nhãn đích mô tả đáp án nên không dùng); chọn "Lorry" khi `instruction` có chữ lorry.
- Ý điền chữ không lặp câu "Type only the missing letters." vì câu hướng dẫn của task (M1.R4, M2.R4) đã là câu đó: một câu hướng dẫn mỗi màn.
- Dòng "x/N answered" hiện ở Stage cho cả bốn bộ, kể cả Discovery Garden.
- Xếp câu: dòng câu đang ghép nằm trên hàng ô; hàng ô vẫn có từng thẻ để chạm gỡ.
- Thẻ đề có nhãn "Continue" nằm trong nút thẻ (cả thẻ là một vùng chạm).
- E2e đi trọn bài tự tính thứ tự chạm từ trường `key` của JSON, không gọi `keyAnswers`/`spellOrder` của ứng dụng.

## Risks / Trade-offs

- [Garden dài trên điện thoại] → khối Practice tests nằm dưới, cuộn dọc; thẻ dùng lại lưới `.grid`. Phase 5 thiết kế lại màn chính.
- [Chọn `testId === 'discovery-garden'` để giữ kicker cũ] → một nhánh nhỏ, xóa khi Phase 3 thay Discovery Garden.
- [Bàn phím iOS che ô nhập] → `scrollIntoView` khi focus; thử thật ở task thủ công.
- [Bài nghe của đề chưa có âm thanh] → không deploy riêng change này; e2e chỉ kiểm tra thao tác trên tranh.

## Migration Plan

Không đổi dữ liệu lưu. Bản nháp Discovery Garden cũ đã được `upgradeDraft` ở change trước. Rollback: revert commit; bản nháp đề thi thử đã tạo nằm ở khóa `…:draft:mock-test-*` và bị bản cũ bỏ qua.
