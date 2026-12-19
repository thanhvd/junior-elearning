# Tasks

Trước khi áp: archive `p3-practice-banks`, `p3-practice-play`, `p3-speaking-voice` theo thứ tự (design Context).

## 1. Tiến độ tính từ bản ghi (2–3 giờ)

- [x] 1.1 Viết `src/progress.ts` với `progressOf(records, lessons)` (design D1, D2: sắp theo `submittedAt` rồi `attemptId`, kết quả mới nhất mỗi thẻ, khu vực theo `lessons`, PC thuộc Speaking, bỏ qua thẻ không còn bài); xác nhận `src/progress.test.ts`: chơi lại cùng lượt không tăng `seen`; Self và Parent tách (QA03); Answer shown không tính `corrected`; thẻ sai rồi lượt sau đúng → rời "Cards to practise"; Skipped/Not assessed chỉ vào "Not checked yet"; đảo thứ tự bản ghi đầu vào cho kết quả bằng nhau (deep equal); không có bản ghi → mọi mẫu số giữ tổng thẻ, tử số 0
- [x] 1.2 Hạt giống trong `progressOf` (D2); xác nhận test: lượt toàn Skipped → 0 hạt (QA04); hai lượt hợp lệ → 2 hạt, gọi lại `progressOf` lần nữa vẫn 2 (QA11); bản ghi đề Phase 1–2 không cho hạt; `score()` của một lượt không đổi khi có/không có hạt

## 2. Màn Progress và hạt (2–2,5 giờ)

- [x] 2.1 Practice Garden hiện "{n} seeds" và nút "Progress"; kết quả lượt hiện "+1 seed" theo `seededAttempts`; màn Progress theo D6 (ba khu vực, "Not assessed" khi mẫu số 0, "Cards to practise" có lý do/bài/nguồn/nút "Practise", "Not checked yet"); xác nhận `e2e/progress.spec.ts`: làm một lượt E8 sai một thẻ rồi Show answer → Progress có thẻ đó với "Answer shown" và nguồn E, bấm "Practise" mở đúng bài E8 (QA15 phần bố mẹ); tải lại trang → số liệu và số hạt như trước; mở lại kết quả lượt cũ từ My results → số hạt không đổi; localStorage không có khóa `…:progress` (D1); xóa tay một bản ghi lượt trong localStorage rồi tải lại → số liệu tính lại đúng, không lỗi

## 3. Bộ lọc My results (0,5–1 giờ)

- [x] 3.1 Hàng nút All, Tests, Speaking, English, Science (`aria-pressed`) trên My results (D6); xác nhận e2e trong `e2e/progress.spec.ts`: có một lượt Science Mini Test, một lượt PW01, một lượt S1B → Tests chỉ còn Science Mini Test, Speaking chỉ còn PW01, Science chỉ còn S1B; điều khiển bằng bàn phím được; mặc định All

## 4. Nối từ kết quả đề (2–3 giờ)

- [x] 4.1 Bảng `testLinks` trong `src/content/practice.ts` theo design D3; xác nhận `practice.test.ts`: mọi task của Discovery Garden, Mock 1, Mock 2, Science Mini Test có ít nhất một bài, mọi bài trỏ tới tồn tại trong `lessons`; xóa thử một mục → test đỏ
- [x] 4.2 `fromAttempt` trong `App` và `practice.sourceAttemptId` cho lượt mới (D4); nút "Practise this skill" trên task có ý sai/trống, "Practise speaking" cạnh "Speaking · Not assessed", khối "Practice from this test" (D6); xác nhận `e2e/progress.spec.ts`: nộp Science Mini Test sai một nhãn ở S.A3 → "Practise this skill" mở S1D, chốt lượt → bản ghi luyện có `sourceAttemptId` bằng `attemptId` của đề, kết quả đề liệt kê lượt đó, điểm đề và bản ghi đề trong localStorage không đổi (so chuỗi JSON trước/sau) (QA13); Mock 2 → "Practise speaking" mở tab Speaking (QA13); task đúng hết không có nút; tiếp tục một lượt dở có sẵn không đổi `sourceAttemptId` cũ; hai hồ sơ cùng tên → kết quả đề của hồ sơ này không hiện lượt luyện của hồ sơ kia

## 5. Đối chiếu từ M1/M2 (1–1,5 giờ)

- [x] 5.1 Thêm `testWords` vào `src/content/practice/english.json` theo PHASE-3 §5.3 và design D5, kiểm tra cùng chỗ với kiểm tra nội dung chặn build của `p3-practice-banks` (`from` là task có thật, `entry`/`lesson` tồn tại, không trùng `term + from`); xác nhận `practice.test.ts`: mục `skateboard` của M1.L1 có `entry`/`lesson` hợp lệ hoặc không có cả hai (giữ ngữ cảnh đề); cho `helicopter` trỏ mã không có → kiểm tra trả lỗi nêu "helicopter"; không có thẻ mới nào sinh từ bảng (số thẻ vẫn 624)

## 6. Nghiệm thu, tài liệu, tích hợp (1,5–2 giờ)

- [x] 6.1 Viết `acceptance.md` trong thư mục change này: QA01–QA15 của PHASE-3 với cách kiểm (Vitest, Playwright, thủ công), test cụ thể và kết quả; ca thủ công ghi "chờ thủ công"; rà điều kiện chuyển Phase 4 ở PHASE-3
- [x] 6.2 Cập nhật `CLAUDE.md`: Status (Phase 3 đã có trong `src/`), Privacy (bundle thêm tranh luyện tập, không thêm âm thanh, giữ quyết định public + noindex của `p3-practice-banks`); xác nhận bằng đọc lại diff
- [x] 6.3 Chạy `npm test`, `npm run build`, toàn bộ e2e (Chromium + WebKit); `dist/` không chứa tệp nào ngoài danh sách `contentFiles` (không PDF, DOCX, MP3 không dùng, không tệp prototype `littleExplorer:p3`)
- [ ] 6.4 **Thủ công, không chặn** (deploy from the server: git pull && scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work): deploy từ server công khai 15.235.167.42 (máy dev không có `proxy-net`): `git pull && scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work`; mở URL, kiểm `noindex` và `robots.txt` vẫn còn
- [ ] 6.5 **Thủ công, không chặn:** trên iPhone Safari ở URL công khai: bé làm một lượt mỗi khu vực, bố mẹ mở Progress tìm thẻ cần giúp trong dưới một phút, đi từ kết quả Mock 2 sang "Practise speaking" và chấm một thẻ (QA15); ghi kết quả vào `acceptance.md`
