# Design

## Context

- Thiết kế đã duyệt: `docs/PHASE-6.html` (một trang, 5 màn: home, play, parent, setup, summary; dữ liệu mẫu 5 thẻ P6-01, P2C-01, P5M-02, PC1-04, PC3-04; hai người chơi Maya/Alex; kết quả AI giả có nhãn). Đã bấm qua mọi trạng thái bằng Playwright: `design-shots/` (83 ảnh) và `design-inventory.md` (27 trạng thái, 128 phần tử/hành vi, mỗi mục trỏ tới task).
- Bài học Phase 5: agent đã tự bỏ phần tử prototype (Print, "Refresh English voices", "Add sample progress", "Save & exit", select → chip); chủ dự án coi đó là bỏ qua kiểm tra. Change này: **không bỏ phần tử nào**; mọi lệch được liệt kê dưới đây và chỉ khi luật cứng/spec buộc.
- Sau 6.3: `.p6` (token, nút, setting, switch, model, meter…), mục Hub "Local Speaking Coach", `coachSettings`, `modelCache`, `asrClient`. Sau 6.4: `buildRubrics`, `evaluate`, `policy`, `feedback`. Sau 6.2: `startCapture`, `prepareAudio`, `quality`, `replay`, `level`.
- App: `App.tsx` điều hướng bằng `Screen`; Practice Garden có tab khu Speaking/English/Science, deck → vòng (`roundsOf`), thẻ nói `Spoken` (đánh giá Self/Parent); Garden Quest chặng 7 là 9 thẻ Speaking "Rated by Parent"; Today (`today.ts`) có bước "With a grown-up · Speaking"; Parent Hub có cổng phép nhân.

## Goals / Non-Goals

**Goals:** mọi mục inventory có mặt trong app (preview: nguyên văn; thật: như design trừ lệch đã liệt kê); luồng thật record → transcribe → evaluate → feedback → save; một hành động chính mỗi trạng thái; ≥ 48 px, bàn phím, en-GB.

**Non-Goals:** báo cáo Speaking, review/thưởng, backup, lưu chữ nói an toàn (`p6-history-parent-hub`); chấm phát âm (6.8); thay giao diện Speak together/Self-rating cũ của Phase 3 (vẫn giữ nguyên).

## Decisions

### UI-D1. Hai chế độ hiển thị cùng component: Coach preview và thật

`CoachPreview` (màn toàn trang `Screen = 'coach-preview'`, mở bằng nút "Open coach preview" trong Setup) dựng lại **toàn bộ** prototype: header P6 (ô 🌱 + "Little Explorer", nav 4 nút, pill người chơi với `<select aria-label="Demo player">` liệt kê người chơi của gia đình), thanh báo "Design preview · …", main (home/play/parent/setup/summary của prototype với dữ liệu 5 thẻ mẫu lấy từ bank thật cùng id), footer "Little Explorer · Local AI Speaking Coach · Phase 6 review". Trạng thái ở bộ nhớ theo người chơi (như `players` của prototype), hẹn giờ 650 ms, chữ nguyên văn kể cả "(simulated)", "Simulated recognised text", "Simulate model download", "Remove demo model", "Ready (demo)", "Clear demo results". Không gọi `getUserMedia`, không tạo worker, không đụng `/models/`, không ghi localStorage (e2e kiểm). Brand là nút "Exit coach preview" (lệch L1). Chế độ thật dùng cùng component con (`CoachHome`, `CoachCard`, `CoachSummary`, `SpeakingReport`, `CoachSetup`) với `mode='real'`; chỗ nào prototype nói về bản xem trước thì đổi chữ (L4–L14). Lý do: giữ mọi phần tử, kể cả bảng điều khiển mô phỏng, mà release không có kết quả giả trong luồng học (§12 "Không dùng mock transcript trong app release"); preview cũng là chỗ so ảnh 1:1 với prototype. Thay thế đã cân nhắc: bỏ bảng "Example response" (bỏ phần tử — trái yêu cầu); để kết quả giả trong luồng thật (trái §12).

### UI-D2. Khu Coach và nav

Màn `Screen = 'coach'` dưới header app. Đầu khu là thanh nav prototype (G02): "Speaking" (home), "Play" (thẻ đang dở hoặc thẻ đầu vòng kế), "For parents" (cổng → Hub "Speaking report"), "Setup" (cổng → Hub "Local Speaking Coach"); nút đang mở `.active` + `aria-current="page"`. Logo header vẫn về Home của app; "Home" trong tóm tắt vòng về Speaking home (giống quy ước "Home inside a round goes back to its area").

### UI-D3. Trò và vòng

`games.ts` (thuần): `pool(game)` từ inventory — Picture Detective: PW (ô có ảnh), P3, P5D, P6; Colours & Numbers: P2C, P2N, P2T; Repeat After Me: P5B, P5M, PW (nghe mẫu bằng giọng đọc trước khi nói); Little Scientist: PC1–3; Speaking Challenge: 9 thẻ Speaking của Garden Quest hiện tại (`questNow()` hoặc blueprint); Talk to Me: P1, P4, P4R (role-play: nhân vật đọc lượt hỏi bằng giọng đọc, bé nói một lượt; không bắt bé đóng hai vai). Vòng = 5 thẻ (prototype "Card n of 5"; §3.5 cho 5–8) chọn xác định: thẻ chưa nói theo thứ tự pool, rồi thẻ partial/retry/uncertain cũ, rồi vòng lại. Deck vào từ Learn → Speaking dùng đúng vòng `roundsOf(lesson)` của Phase 3. Câu nhiều phần (vd PC1-01 hai nhóm, P5D hai câu) = nhiều lượt nói ngắn (`stepId`) trong một item, một kết quả tổng của thẻ.

### UI-D4. Máy trạng thái thẻ

`coachController` (thuần, test bằng vitest): `ready → requesting → recording → processing → feedback`, `requesting → ready` (từ chối/hủy), `recording → ready` (Cancel), `processing → ready` (Cancel/lỗi thiết bị), `feedback → ready` (Try again/Next) — đúng §5.2. Mỗi Tap to speak bắt `VoiceContext` (profileId, roundId, itemId, stepId, attemptId mới, epoch); đổi thẻ/người/ẩn trang/tắt Coach → epoch mới. Silence gate (6.2) → `technical-error` không gọi worker. Sau 3 lần tự động liên tiếp không verified ở một thẻ: phản hồi kèm gợi ý "Listen to the example" hoặc "Speak together" (§3.5), bé vẫn chọn thử lại được; không khóa. Mở ví dụ trước lần đạt → `hintBeforeAttempt: true` cho lần sau; mở sau khi đạt → giữ kết quả (§3.6, B03). Không đếm giờ khi chưa thu; không TTS khi đang thu.

### UI-D5. Lưu (adapter hoàn thiện ở đây)

- Lần nói có kết quả (kể cả `technical-error`, để tính độ tin cậy kỹ thuật) → `hk1:v1:{profileId}:speak:{attemptId}` (`SpeakingAttemptV1`, ghi một lần, `safeTranscript` không bao giờ ở change này).
- Vòng dở → `…:draft:speak-{roundId}`: nguồn (`{ kind: 'game', game } | { kind: 'lesson', lessonId, round } | { kind: 'quest', questId, stage }`), danh sách thẻ, vị trí, mỗi thẻ `{ attemptIds, verdict, mode: 'local-ai'|'parent', hintBeforeAttempt, skipped }`; ghi sau mỗi hành động xác nhận (Next, Skip, Save & exit).
- Vòng xong → `…:attempt:{roundId}` (`AttemptRecord` `mode: 'speaking'`, bất biến, có `contentVersion`, `rubricVersion`, `policyVersion`, mỗi thẻ `outcome: 'not-assessed'` + `ai: { verdict, scope, attemptIds }`); chặng Quest: bản ghi chặng hiện có thêm `ai` cho thẻ, điểm chặng/seed không đổi.
- Commit qua `speakingAdapter.commitAttempt(attempt, expectedRevision)` → `CommitResult`; lỗi lưu → "Not saved. Ask a grown-up to free some space or export a backup." (luồng lỗi lưu sẵn có), không báo Saved trước commit. Reload giữa chừng → mở lại ở Ready của thẻ đang làm, không khôi phục âm (§7.2.6). Phần cứng hoá (hai tab, thưởng idempotent, restore) ở `p6-history-parent-hub`.

### UI-D6. "I heard …" chỉ trên thẻ an toàn

Khối `.heard` chỉ hiện khi có chữ thật, rubric không `privatePrompt`, kind thuộc nhóm đóng (exact-concept, number, closed-polarity, ordered-slots, concept-set, picture-facts) và verdict không phải `technical-error` (§3.4). Chữ hiện là `rawText` đã cắt độ dài (≤ 80 ký tự), render bằng text (không HTML). Không bao giờ lưu.

### UI-D7. Seam kiểm thử thay ASR (chỉ dev/e2e)

`src/speaking/testSeam.ts`: khi `import.meta.env.DEV` hoặc build `VITE_COACH_FAKE=1`, nếu `window.__coachFakeAsr` có thì `asrClient` gọi nó thay worker (trả `AsrEvidence` có `modelId: 'FAKE'`); bản build production không có seam (`grep -r "__coachFakeAsr" dist/` rỗng). Dùng cho e2e luồng (D06, D07, C05) và so ảnh trạng thái thật. Luồng micro + model thật được test ở `e2e/asr.spec.ts` (6.3) và `p6-verification-pilot`.

### UI-D8. So ảnh

`scripts/compare-screens.mjs` thêm `const protoP6 = (steps) => …` mở `docs/PHASE-6.html` (n = 6, không đăng nhập) và các màn: `p6-home`, `p6-ready`, `p6-ready-together`, `p6-ready-setup`, `p6-recording`, `p6-checking`, `p6-verified`, `p6-verified-example`, `p6-partial`, `p6-partial-example`, `p6-retry`, `p6-uncertain`, `p6-technical`, `p6-parent-check`, `p6-together-done`, `p6-summary` (preview, khớp 1:1) và bản `-real` của từng màn thẻ (chế độ thật với `__coachFakeAsr`, chỉ được khác chữ của L6–L11 và header L1). Probe: `.primary`, `.secondary`, `.plain`, `.listen`, `.mic`, `.option`, `.game`, `.tag`, `.feedback`, `.heard`, `.stat`, `.meter` ở rest/hover/active. `setup`/`report` do 6.3/6.6 thêm.

## Lệch so với design (cần user duyệt)

Mỗi lệch chỉ vì luật cứng của CLAUDE.md hoặc yêu cầu của PHASE-6 buộc; preview luôn giữ nguyên prototype.

| # | Inventory | Prototype | App (chế độ thật) | Buộc bởi |
|---|---|---|---|---|
| L1 | G01, G20 | Header P6: ô 🌱, "Little Explorer", tiêu đề tab "… Design preview" | Giữ header sẵn có của app (logo SVG = Home, chip người chơi). Preview dùng header P6; brand của preview là nút "Exit coach preview" (prototype không bấm được) | PHASE-6 §1 "không thay đổi giao diện hoặc hành vi cũ ngoài điểm tích hợp"; CLAUDE.md "logo in the header = Home"; preview cần đường thoát |
| L2 | G02, H04, P18, S5, R04 | "For parents", "Setup", "⚙ Speaking setup", "Open speaking setup", "Review my cards" mở thẳng | Đi qua cổng phụ huynh (phép nhân) rồi tới mục Hub tương ứng | CLAUDE.md: "Parent Hub behind a times-table check"; spec `parent-hub` "Cổng phụ huynh" |
| L3 | G03 | `<select>` "Demo player" Maya/Alex | Thật: đổi người bằng luồng "Switch player" sẵn có; preview: select liệt kê người chơi của gia đình | PHASE-6 §1 (không đổi header/hồ sơ); hồ sơ thật không có Maya/Alex |
| L4 | G04, G05, G20 | Thanh báo "Design preview …", footer "… Phase 6 review" | Chỉ ở preview | Câu "No microphone access, AI model" sai ở chế độ thật (§12 không giả lập trong release) |
| L5 | H12 | Ghi chú "Full implementation also includes scripted Talk to Me rounds and all 27 speaking decks." | Thêm ô 💬 "Talk to Me" · "Ask and answer, one turn at a time." (kiểu `.game`, nền `#e7f3fd`) và nút `.plain` "All 27 speaking decks" (mở tab Speaking của Practice Garden) thay ghi chú | PHASE-6 §3.5 (Talk to Me là một trò bắt buộc), §3.1 (giữ nguyên các deck) |
| L6 | P21, P28, P29 | "● Listening… (simulated)", "Local model simulation", "No recording is being processed in this preview." | "● Listening…", "Local speaking coach", "Your voice stays on this device." | §12 DoD, §7.4 (chỉ hứa điều đúng) |
| L7 | P22 | Sóng chỉ là animation | Giữ animation và chiều cao vạch; nhân thêm mức micro sống; thêm đồng hồ đếm lên nhỏ "0:03" dưới "Speak slowly and clearly." | §3.2 "Timer đếm lên … mức âm lượng", §9 6.2 |
| L8 | P34 | "Simulated recognised text" luôn hiện | "I heard", chỉ ở thẻ an toàn có chữ thật (UI-D6) | §3.4 "Chỉ hiện I heard … trên thẻ an toàn khi có kết quả text thật" |
| L9 | P41 | "Local English voice is unavailable in this preview.", "Replay is available in the real recorder, not this design preview." | "Local English voice is unavailable on this device."; Hear myself phát thật nên câu thứ hai không dùng | Đúng sự thật; §3.4 |
| L10 | P42 | Aside "Review controls" · "Choose a card and a simulated speaking outcome." | Cùng aside, h3 "Your cards" · "Choose a card." | Câu prototype mô tả mô phỏng |
| L11 | P43 | Nhóm "Example response" (5 kết quả giả) | Chỉ ở preview | §12 "Không dùng mock transcript trong app release" |
| L12 | R01, R03, R12, R13, U01, U03, U08 | "For parents · demo", "· This preview session", "Complete a simulated round…", đoạn Privacy nói về preview, "For parents · setup preview", "…in the planned app", "Actual model size … must be measured before release." | "For parents", "{name} · {khoảng lọc}", "No cards yet. Complete a round to see the report.", "Your voice is processed on this device. Recordings are not saved." + "Results are kept separately for each player.", "For parents", "Your voice is processed on this device. Recordings are not saved. No paid API is required.", "Download size: {n} MB. It stays on this device until you remove it." | §7.4 (đúng câu hứa), đúng sự thật |
| L13 | R14 | "Clear demo results" | "Clear saved speaking text" | §7.3 (phải có), thật không có kết quả demo |
| L14 | U06–U11, U14, U18–U20 | Không có dung lượng, tiến độ, Cancel, lỗi tải, kiểm micro thật, lưu chữ nói, lối vào preview | Thêm dòng dung lượng ở thẻ model; `.meter` + %, "Cancel", thông điệp lỗi; "Microphone check" xin quyền thật ("The browser will ask for permission."); hàng "Save speaking text" + nút "Clear saved speaking text"; nút "Open coach preview"; "Simulate model download" → "Download model", "Remove demo model" → "Remove offline model", "Ready (demo)" → "Ready" | §3.2 (kích thước tải), §5.1 (byte/%/Cancel), §7.3 (lưu/xóa chữ an toàn), UI-D1 |
| L16 | U06, S23–S26 | Thẻ "Base English" được chọn sẵn (Maya của prototype) | Thẻ được chọn sẵn của một hồ sơ mới là model của `devicePolicy` theo lớp máy (`policy.json` p6-policy-1: Tiny English ở mọi lớp), nên lần đầu mở Setup thấy "Tiny English · Selected"; phụ huynh vẫn chọn Base được; khi chọn Base thì giống prototype | PHASE-6 §2.1 "Không cố định mặc định trước thử thực tế" + benchmark 6.1 (`p6-model-spike` D7) |
| L17 | P02–P11, P42 | Câu hỏi và nhóm của 5 thẻ mẫu (vd P5M-02 "What do we say for two?", nhóm "One or Many?"), icon riêng mỗi thẻ (🐴, 🎨, 🦶, 🌱, ✋) trong danh sách thẻ | Câu hỏi đúng chữ của bank (`prompt`, vd P5M "Two or more?"); riêng thẻ Describe the Picture có tranh (P6-01…04, `prompt` là chú thích tranh "Girl • horse") hỏi instruction của deck "Say one or two sentences." như prototype và PHASE-6 §3.3 (`questionOf`, sửa ở verify); tag nhóm = tên trò (vd "Picture Detective"), thẻ Speaking Challenge dùng tiêu đề thẻ của chặng 7 Quest; icon trong danh sách = emoji của trò (🖼️, 🎨, 🦜, 🔬, 🏅, 💬) | CLAUDE.md "Keep original exam sentences verbatim", "Don't free-write"; dữ liệu không có icon riêng mỗi thẻ |
| L18 | P13, P19 | Requesting không có trong prototype (bấm → Listening ngay) | Trong lúc chờ quyền micro: nội dung Ready, "Tap to speak" tắt, "Cancel" (`.plain`) thay "Speak together"; "🔊 Listen to the question" tắt | §5.2 cạnh `requesting → ready` (Cancel) |
| L19 | P16, B13 | "Use AI coach" luôn có ở Ready together khi Coach sẵn sàng | Ẩn ở P1-01 (câu hỏi tên thật) | CLAUDE.md "The real-name question (P1-01) never goes to speech recognition" |
| L20 | P35 | "🔊 Hear myself" luôn bấm được | Tắt khi không có bản ghi trong bộ nhớ (Speak together, sau Audio issue không thu được) | §3.4 chỉ phát bản thật mới nhất |
| L21 | P31–P39, A6 | Không có gợi ý sau nhiều lần | Từ lần tự động thứ 3 liên tiếp không Verified: thêm dòng `FEEDBACK['speaking.hear']` ("Listen to the example, then try once more.") và nút "Speak together" | §3.5, UI-D4 |
| L22 | H05 | "Continue speaking · Card n of 5 · {group}" luôn của vòng prototype | Có vòng dở: "Card {n} of {N} · {tên thẻ}" của vòng mới nhất; không có: "Card 1 of {N} · Picture Detective" và "Continue →" mở vòng Picture Detective kế | UI-D3; giữ phần tử luôn hiện |
| L23 | G02 | Nav 4 nút trong header P6, giữa brand và pill người chơi; dồn xuống dòng riêng ở ≤ 850 px | Nav nằm **trong header của app**, giữa logo và các nút của app (âm thanh, "For parents", chip người chơi), như prototype, khi ba phần vừa một dòng (≥ 1280 px); hẹp hơn thì xuống dòng riêng dưới header như prototype ở ≤ 850 px (sửa ở verify: trước đó nav ở đầu khu Coach) | Header app có thêm 2 nút (âm thanh, "For parents") nên ngưỡng xuống dòng là 1279 px thay vì 850 px (L1 giữ header app) |

Kích thước chạm: mọi nút prototype đã ≥ 48 px (`.option` 46 px → app dùng 48 px; brand của Coach preview giữ `min-height: 48px` vì ở ≤ 470 px ô 🌱 chỉ 40 px — **L15**, buộc bởi CLAUDE.md "Touch targets ≥ 48 px"). Mã màu tương phản giữ nguyên prototype.

## Bổ sung theo spec (không có trong prototype)

Dùng thành phần sẵn có của PHASE-6.html/PHASE-3..5, không đổi phần tử prototype: A1 nút "Speak with Little Explorer"/"Speak together" ở deck Speaking (Learn) — kiểu `.secondary`/`.plain`; A2 "Speak with AI" ở bài Speak Like a Scientist; A3 CTA "Continue speaking"/"Review speaking" trên Home/Today; A4 thẻ Coach trong chặng 7 Garden Quest (bố cục thẻ P6 thay khung thẻ PHASE-4 khi ở chế độ AI: "Save & exit" = về Map, danh sách thẻ = Back, hàng nút dưới giữ "Finish stage" của PHASE-4 giữa "Save & exit" và "Skip card", cùng hộp "Finish stage?"; sau kết quả AI thẻ về khung PHASE-4 để người lớn chấm); A5 các khối lỗi §3.4 ("Speaking coach is getting ready." / "You can speak together while we get it ready.", "Microphone is off." / "Ask a grown-up to allow the microphone.", "Speaking coach is not available in this browser.", thiếu bộ nhớ → "This device needs a lighter model.") trong khối `.feedback.blue` của thẻ; A6 gợi ý sau 3 lần thử; A7 đồng hồ (L7). Tất cả liệt kê ở đây để chủ dự án thấy.

## Risks / Trade-offs

- [Preview bị bé dùng để "được Verified"] → preview chỉ mở từ Setup (sau cổng), không ghi gì, không thưởng, có thanh báo "Design preview".
- [Khối thẻ P6 trong chặng Quest khác thẻ PHASE-4] → chỉ khi Coach bật cho hồ sơ; tắt thì chặng y như cũ (C01).
- [Thẻ 5 cố định khác 5–8 của §3.5] → giữ "of 5" như prototype; deck Learn dùng kích thước vòng Phase 3.

## Quyết định khi áp

Agent A (Part 0 + task 1–5); task 6–9 do agent B.

- **Màn và tên:** khu Coach là `Screen = 'coach'` (`main.coach.p6`, nền `Backdrop variant="p6"`); mục Hub "Local Speaking Coach" đổi tên màn thành `'coach-setup'` (lớp `main` của mục đó là `speaking-setup hub p5`: `.coach-setup` là gốc của CoachSetup, `main.coach` là khu Coach). `Coach.tsx` nạp lười (`React.lazy`), kèm rubric, evaluator, `CoachCard`, `CoachSummary`: chunk riêng `Coach-*.js` 54 kB (gzip 16.9 kB).
- **Lối vào hiện có:** Setup "Back to speaking →" mở Speaking home khi có người chơi (U15; trước đây về Learn · Speaking). Lối vào cho bé (Learn, Home/Today, chặng 7) là task 7 của agent B. Cổng: `openGate(section)` của `App.tsx` nhớ mục Hub cần mở; "Setup"/"⚙ Speaking setup"/"Open speaking setup" → Local Speaking Coach; "For parents"/"Review my cards" → Overview cho đến khi `p6-history-parent-hub` có "Speaking report".
- **Ba công tắc + model:** `ai = coachEnabled() ∧ consent ∧ supported() ∧ (model 'ready' sau refreshModel ∨ seam FAKE)`; tắt → Ready together + "Open speaking setup" (P18). Mở khu Coach khi đã bật làm `refreshModel` khởi động pack đã tải (không tải gì mới).
- **Vòng (UI-D3/D5):** `testId` `speak-{game}`; draft lưu ngay khi bắt đầu vòng (mọi `speak:` thuộc một vòng đã có trên máy) và sau Next/Skip/Save & exit/chọn thẻ; Save & exit giữ vị trí thẻ đang làm (kết quả Feedback không technical được ghi vào thẻ đó); thẻ cuối → `finishRound` (bản ghi `attempt:{roundId}` `mode: 'speaking'`, rồi draft `status: 'submitted'`) → tóm tắt. "Play again" = vòng mới cùng nguồn. Draft và bản ghi vòng có hình dạng backup v1 kiểm (`attemptId`, `testId`, `status`, `answers`; `score`, `groups`); `listAttempts` bỏ `mode: 'speaking'` nên danh sách Phase 1–5 không đổi.
- **Tóm tắt (§6.3):** mẫu số = thẻ có scope `answer` và verdict verified/partial/retry; "Needs a check", Parent check, Audio issue, Skipped không vào. Vòng Picture Detective có 4 verified + 1 Parent check → "4 of 4 checked · 0 skipped" (giống prototype).
- **"I heard":** theo UI-D6, cả ở "Needs a check" khi có chữ thật trên thẻ an toàn (prototype không có chữ ở kịch bản "Unclear speech"); không ở thẻ manual (P6-05, PC*), không ở P1-01, không bao giờ lưu.
- **Repeat After Me:** thẻ chuẩn; "nghe mẫu trước khi nói" = "Show an example" + "🔊 Listen to the example" (mở trước khi đạt → `hintBeforeAttempt`). P5W không thuộc trò nào (inventory), vào qua "All 27 speaking decks".
- **Thẻ Quest ghép (P2C+P2N):** một lượt nói mỗi item, kết quả thẻ = kết quả kém nhất.
- **Retry ở chế độ thật:** policy p6-policy-2 chỉ cho `verified`/`partial`; `retry` thành "Needs a check" — đúng, không giả. Vì vậy không có màn `p6-retry-real`.
- **Seam FAKE (UI-D7):** `fakeAsr()` trả null bằng điều kiện hằng ngoài dev/`VITE_COACH_FAKE=1`; `dist/` không có `__coachFakeAsr` (đã grep). `release-check` thêm: lỗi nếu `VITE_COACH_FAKE` được đặt hoặc `dist/` có `__coachFakeAsr`. Trả lời FAKE đi qua `gateInput`/`cleanText`/`guardOutput` như client thật; `modelRevision`/`engineVersion` = `FAKE`.
- **e2e WebKit:** micro giả phải gán trên `MediaDevices.prototype.getUserMedia` (WebKit bỏ qua hàm gán trên `navigator.mediaDevices` khi một cú chạm gọi nó). WebKit của Playwright là iPad → `tablet-wasm` → mọi kết quả tự động "Needs a check" (đúng, không có cohort).
- **Bundle:** entry `index-*.js` 544.40 kB, gzip 155.49 kB (mốc 6.0: 151.57 kB → +3.92 kB); css gzip 15.27 kB (mốc 13.14 → +2.13 kB); tổng +6.05 kB < 10 KB.
- **So ảnh (`-real`, build `VITE_COACH=1 VITE_COACH_FAKE=1` trên :4174, 1280 và 390, `--probe`):** p6-home, ready, ready-together, ready-setup, recording, checking, verified, verified-example, partial, partial-example, uncertain, technical, parent-check, together-done, summary. Khác còn lại đều là lệch đã liệt kê: header/nav (L1, L23), chữ L6–L10, câu hỏi bank + emoji trò (L17), `.option` 48 px (L15), đồng hồ đếm lên (L7), Hear myself tắt khi không có bản ghi (L20), "I heard" theo UI-D6. Sửa trong lúc so: `.p6 .primary:active` không còn ghi đè cỡ `.mic` khi nhấn. p6-summary-real: 0 dòng khác.

Agent B (task 6–9 + D07 của 1.1):

- **Coach preview (6.1, 6.2):** `src/screens/CoachPreview.tsx` (chunk lười riêng, 19 kB, gzip 5.9 kB) chép thẳng script của prototype: trạng thái riêng trong một ref (`players`, `who`, `screen`, `state`, `scenario`, `result`, `showExample`, `hintUsed`, `run`, `timer`), cùng các hàm `go/choose/listen/start/finish/useManual/manualDone/toggleExample/saveNext/retry/saveExit/parentMark`, hẹn giờ 650 ms kiểm token (run, người chơi, thẻ, màn), `pagehide` → `endPending`. 5 thẻ = id của bank với chữ prototype; ảnh P6-01 = `/content/practice/p6-01.png` (sha256 trùng ảnh nhúng trong prototype). Màn tóm tắt và các ô số của báo cáo dùng lại `CoachSummary`/`Metrics` của chế độ thật. Gốc là `.p6.page.coach-preview` (lớp `.preview` đã có nghĩa ở Backup, thêm padding 17 px). Người chơi demo = tên các hồ sơ của gia đình (không có thì Maya/Alex); người đầu chọn Base, người khác Tiny, như prototype. Thoát: brand "Exit coach preview" (L1) → về Setup. Không `getUserMedia`, không `/models/`, không ghi localStorage (e2e B10). `.option` 48 px (L15) giữ ở cả preview, nên `main` cao hơn 20 px; brand giữ `min-height: 48px` (L15: ở ≤ 470 px ô 🌱 chỉ 40 px).
- **Learn (7.1):** khi `coachOn` (cờ ∧ đồng ý ∧ hỗ trợ ∧ model sẵn sàng/đã lưu ∨ FAKE, `src/speaking/coachOn.ts`, `modelCache` nạp động để entry không lớn), hộp chọn vòng của deck Speaking có nhóm "How to speak": "Speak with Little Explorer" (Science "Speak Like a Scientist": "Speak with AI") / "Speak together", mặc định AI. AI mở vòng Coach nguồn `{kind: 'lesson', lessonId, round}` (đúng thẻ của `roundsOf` Phase 3, testId `speak-practice-{lesson}-r{n}`, bản ghi `mode: 'speaking'`, không vào lịch sử Practice nên không ghi hai lần). "Speak together" = vòng Phase 3 nguyên vẹn. Coach tắt → hộp chọn như cũ, bài một vòng mở thẳng như cũ.
- **Today (7.2):** `todayOf` nhận `speaking: {open, review} | null`; draft `speak-*` thành bước "Continue speaking" (xếp theo `updatedAt` cùng các draft khác), có thẻ partial/retry/uncertain → bước kế hoạch "Review speaking" (nguồn `{kind: 'review'}`, `reviewCards` của `games.ts`). Coach tắt → `null` → Today y như cũ (test).
- **Chặng 7 (7.3):** chặng Quest dùng `PracticeCard`, nên thẻ Coach (`StageCoach` của `Coach.tsx`, bố cục P6 trong `div.p6.stage-coach`) gắn qua prop `coach` của `PracticeCard`, không qua `Stage.tsx`. Mỗi thẻ Speaking mặc định AI khi Coach bật; Speak together (nút trong thẻ) → thẻ tay của Phase 4, có nút "Speak with Little Explorer" để quay lại. Kết quả AI lưu ở log thẻ của draft chặng (`OralLog.ai`, `CardRow.ai`: verdict, scope, mode, attemptIds, hintBeforeAttempt) và vẫn cần người lớn chấm "On my own/With help" như Phase 4; hành động `ai` bị từ chối khi thẻ đã chấm/bỏ qua. Điểm chặng, seed, "Rated by Parent" không đổi (`src/stage-coach.test.ts`: 73 auto = 43 English + 30 Science, 8 Try It Out, 9 Speaking; 5 thẻ AI cho cùng outcome/rater/điểm/seed). ~~Ở chế độ AI không có "Finish stage"~~ → sửa ở verify: "Finish stage" (PHASE-4, có trong luồng chặng sẵn có) giữ trên thẻ Coach, mở cùng hộp "Finish stage?" ({n} not done…).
- **Lỗi (8.1):** e2e từng nhánh bằng stub: `__micError` (NotAllowedError, NotFoundError, NotSupportedError), `__asrError` (model-failed, out-of-memory), `SpeechSynthesis.prototype.getVoices = () => []` (WebKit bỏ qua stub trên instance). Mỗi khối có "Speak together"/"Try again" và đường về.
- **Truy cập (9.3):** e2e 390×844, 320×640, 820×1180 trên Chromium + WebKit cho Coach và preview: không cuộn ngang, nút ≥ 48 px (`.switch` 37 px được tính vùng chạm `::after`), Tab có viền focus 3 px, `role="status"`, giảm chuyển động (OS và Motion của app) tắt sóng.
- **"For parents"/"Review my cards":** vẫn → Overview qua cổng cho tới khi 6.6 thêm "Speaking report" (khi đó đổi đích trong `openGate`). `Metrics` của `CoachSummary.tsx` dùng lại được cho báo cáo 6.6.
- **Bundle (sau task 6–9):** entry `index-*.js` 549.94 kB, gzip 157.28 kB (mốc 6.0: 151.57 → +5.71 kB); css gzip 15.70 kB (mốc 13.14 → +2.56 kB); tổng +8.27 kB < 10 KB. Chunk: Coach 45.6 kB (gzip 14.6), CoachPreview 19.1 (5.9), CoachSummary 8.4 (3.0), CoachSetup 5.9 (2.2), modelCache 5.2 (2.2).
- **So ảnh 9.1 (agent B, `APP_URL=http://localhost:4174/?coach=1`, dev `VITE_COACH=1`, 1280 + 390, `--probe`, 37 màn):**

  | Màn | Dòng probe khác | Lý do |
  |---|---|---|
  | p6-home, p6-preview-report-empty, p6-preview-report, p6-preview-report-marked, p6-preview-setup, p6-preview-setup-tiny, p6-preview-alex | 1 | brand `min-height` auto → 48 px (L15; ở 1280 ô 49 px nên không thấy) |
  | p6-ready, ready-together, ready-setup, recording, checking, verified, verified-example, partial, partial-example, retry, uncertain, technical, parent-check, together-done | 6 | brand (như trên) + `.option` 46 → 48 px ×4 trạng thái + `main` cao hơn 20 px do `.option` (L15) |
  | p6-summary | 3 | brand + rộng select 60/64 px: độ rộng theo lúc phông nạp xong (đo lại cùng máy: prototype 64 px, preview 64 px), không phải khác thật |
  | p6-home-real | 1 | thẻ cao hơn 27 px: ô Talk to Me + "All 27 speaking decks" (L5) |
  | p6-ready/ready-together/ready-setup/recording/checking/uncertain-real | 4–7 | `.option` (L15), câu hỏi bank một dòng (L17), đồng hồ đếm lên + chữ thật (L6, L7), "I heard" không ở "Needs a check" khi không có chữ (UI-D6, L8) |
  | p6-verified/verified-example/partial/partial-example/technical-real | 4 | chỉ `.option` (L15) |
  | p6-parent-check-real | 7 | `.option` (L15), thẻ manual không có "I heard" (UI-D6, L8), tag/câu hỏi của thẻ bank (L17) |
  | p6-together-done-real | 7 | `.option` (L15), "Hear myself" tắt vì Speak together không có bản ghi (L20) |
  | p6-summary-real | 0 | — |

  Ảnh: preview trùng prototype từng điểm ngoài `.option` 48 px (L15). Header/nav của các màn `-real` là L1/L23 (ngoài probe). Sửa trong lúc so: gốc preview đổi tên `.preview` → `.coach-preview` (lớp Backup thêm padding 17 px làm lệch toàn trang), brand `transition: all 0s` như prototype.

### Verify (2026-12-20)

So ảnh độc lập (build `VITE_COACH=1 VITE_COACH_FAKE=1` trên :4174, 1280 + 390, `--probe`): 22 màn preview (p6-home … p6-together-done, p6-summary, p6-preview-report-empty/report, p6-preview-setup/-tiny, p6-preview-alex; p6-preview-report-marked chỉ ở 390 vì máy ngủ giữa chừng) và 15 màn `-real`. Preview: khác prototype đúng 1 dòng (brand `min-height` 48, L15) hoặc 6 dòng (+ `.option` 48 px và `main` cao hơn 20 px, L15); ảnh trùng. Sửa:

- **Câu hỏi P6:** thẻ Describe the Picture có tranh hiện chú thích tranh "Girl • horse" làm câu hỏi; design và PHASE-6 §3.3 dùng "Say one or two sentences." (instruction của deck, có trong dữ liệu) → `questionOf` (games.ts) cho h2 và "Listen to the question"; L17 thu hẹp.
- **Nav (L23):** không bị L1 buộc phải nằm ngoài header → portal vào header app, giữa logo và các nút của app như prototype; xuống dòng riêng ở ≤ 1279 px (header app có thêm hai nút).
- **"Finish stage" ở chặng 7 chế độ AI:** luồng PHASE-4 sẵn có có nút này; chế độ AI làm mất → thêm vào hàng nút dưới của thẻ Coach, cùng hộp "Finish stage?" (e2e D07).
- **Đồng hồ L7:** lớp `.clock` (viên thời gian của bài kiểm tra) lọt style nền/padding vào đồng hồ của Coach → đổi thành `.elapsed`; giảm chuyển động giữ đúng chiều cao vạch của design (trước: 77,5 %).
- **Test:** backup v1 export/check/restore với `ai` trên thẻ chặng, bản ghi vòng `mode: 'speaking'` và draft `speak-*`, cùng thẻ chặng cũ không có `ai` (backup.test.ts).

L21 (gợi ý sau 3 lần) có trong spec "Phản hồi và hỗ trợ"; L22 là dữ liệu thật của cùng phần tử H05 (UI-D3, cột "Chế độ thật" của H05); L18–L20 buộc bởi §5.2, luật P1-01, §3.4 — giữ.


Bundle sau verify: entry `index-*.js` 550.10 kB, gzip 157.33 kB (mốc 6.0: 151.57 → +5.76 kB); css gzip 15.74 kB (mốc 13.14 → +2.60 kB); tổng +8.36 kB < 10 KB. Entry chỉ có `storeAdapter` (Today đọc vòng dở); rubric, evaluator, preview nằm ở chunk lười. Kiểm 9.3 (e2e) nay gồm cả nút nav trong header.
