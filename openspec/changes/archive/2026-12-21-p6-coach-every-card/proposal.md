# Proposal

## Why

Owner (2026-12-21): "tất cả bài speaking đều cho user được speak chứ, tôi thấy nhiều bài vẫn không có nút tap to speak mà chỉ có No recording." Hôm nay thẻ Coach trong vòng chỉ có ở chặng 7 Garden Quest; mọi thẻ nói khác (deck Speaking mở kiểu thường, English EV1–EV4/EA/EU, Science S1A/S2A/S2C/S2D/S2E/S3A/S3B/S3C/S3G, phần Speaking của Mock Test 3–7, thẻ nói trong My review list) chỉ có thẻ tự chấm với "No recording", dù Coach đã bật cho bé. PHASE-6 §3.1 giới hạn Coach ở Learn → Speaking, Today, Speak Like a Scientist và chặng 7; owner nay mở rộng ra mọi thẻ nói.

## What Changes

- Khi Coach dùng được cho người chơi (flag ∧ consent ∧ trình duyệt ∧ model, không đổi), MỌI thẻ nói (oral) mà bé trả lời có thẻ Coach trong vòng theo đúng mẫu chặng 7 (A4): thẻ bắt đầu bằng Coach cho tới khi có kết quả AI rồi về khung cũ cho người lớn chấm; "Speak with Little Explorer" chuyển lại. Áp dụng cho: vòng Practice của cả ba khu (Speaking, English, Science), chặng 7 (đã có), phần Speaking Mock Test 3–7, thẻ nói trong My review list.
- Vòng trộn thẻ đóng và thẻ nói (EU, S2C, S2D, S2E, S3B, S3C, S3G): thẻ Coach chỉ liệt kê các thẻ nói của vòng; thẻ đóng giữ khung Phase 3.
- Thẻ ngoài 320 item có rubric (English, Science, Mock): đánh giá `manual` ("Parent check"), không bao giờ có kết luận tự động, không gửi vào nhận dạng, không viết rubric mới, không `safeTranscript`.
- Câu hỏi tên thật (P1-01, và thẻ Mock có bank P1-01 như M3.O1): không có "Tap to speak", chỉ "Speak together" như hiện nay.
- Mock Test 3–7 Speaking: Coach được nghe (chỉ trong bộ nhớ, "Hear myself"); không ghi `speak:`, không ghi kết quả AI vào lượt; không mẫu/gợi ý trước khi chấm; chấm của phụ huynh vẫn quyết định; phần vẫn ngoài Practice progress, bằng chứng item, My review list, Today, phần thưởng.
- Speaking report: thẻ Coach trong vòng Practice có hàng dưới tên bài (deck) của nó; không có mẫu số 320 nào bị đổi.
- Footer "No recording" giữ nguyên trên thẻ tự chấm; Coach tắt → mọi thứ như trước.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `speaking-coach`: thêm yêu cầu thẻ Coach trong mọi vòng có thẻ nói, đánh giá manual ngoài rubric, câu hỏi tên thật.
- `mock-oral-assessment`: "Không micro" đổi thành Coach có thể nghe trong bộ nhớ mà không lưu gì và không ảnh hưởng chấm.
- `speaking-history`: hàng báo cáo cho thẻ Coach trong vòng Practice.
- `review-queue`: thẻ nói của My review list dùng được Coach.

## Impact

- Mã: `src/screens/Practice.tsx` (PracticeCard: `coachHere` cho mọi vòng, slot mang danh sách thẻ nói), `src/screens/Coach.tsx` (`StageCoach`: thẻ ngoài kho, exam), `src/screens/CoachCard.tsx` (prop `exam`), `src/screens/Review.tsx` (slot Coach), `src/App.tsx` (truyền `coach` khi `coachOn`), `src/speaking/game/games.ts` (`toCard` nhận thẻ dự phòng), `src/speaking/game/coachController.ts` (riêng tư theo bank), `src/speaking/reports/speakingMetrics.ts` + `src/screens/SpeakingReport.tsx` (hàng Practice).
- Test: vitest (games, coachController, speakingMetrics), Playwright `e2e/coach-every-card.spec.ts`.
- CLAUDE.md: Status (phạm vi Coach), dòng storage `mock-test-N-oral`.
- Không thêm phụ thuộc, không khoá storage mới, không đổi backup.
