# Nghiệm thu Phase 2

Ngày chạy tự động: 19/12/2026, nhánh `main` (change `p2-results-history`). Vitest 117/117. Playwright 175 qua, 11 bỏ qua trên WebKit (iPad gen 7) vì ca âm thanh chỉ chạy trên Chromium, 0 lỗi. `npx tsc -b` qua. `npm run build` qua, bản build không có `__audio` hay "Dev: fill". Đã xem ảnh chụp Results (Mock 1, Mock 2 có sự cố âm thanh, Science, lượt hết giờ) và My results ở 390 × 844 và 1366 × 768 từ `vite preview`.

"Chờ thủ công" = cần thiết bị thật, loa thật hoặc bé thử; không chặn archive (task 4.4).

## Ca T01–T24

| Mã | Kết quả | Cách kiểm |
|---|---|---|
| T01 | Đạt | Vitest `content.test`: 9/8/8 nhóm, 48/43/30 ý, ví dụ không chấm, không Speaking; Playwright `results` T24 (mẫu số 10 và 38) |
| T02 | Đạt (máy) · chờ thủ công (đối chiếu đề giấy) | Vitest `content.test` khớp bảng PHASE-2 §3.1–3.3; xem 68 tranh ở `p2-test-content` 3.2 (không logo, không chữ tiếng Việt). Phụ huynh đối chiếu đề giấy: `p2-test-content` 5.2 |
| T03 | Đạt | Vitest `content.test` (Track 07 cho task 1, không lấy Part 4); Playwright `exam` "§2 step 2 and T03" |
| T04 | Đạt | Playwright `exam`: chưa kiểm tra loa khóa Start; tệp lỗi giữ khóa, không có bản nháp; thành công → bản nháp lúc bấm; bài nghe không trả lời (iOS, D5) không khóa sau 15 giây |
| T05 | Đạt (Chromium) · chờ thủ công (loa thật) | Playwright `exam` T05: đổi câu giữ bộ phát, đổi task dừng và giữ chỗ |
| T06 | Đạt | Playwright `tests` T06: ví dụ khóa, nối sai người được nhận |
| T07 | Đạt | Vitest `scoring`/`session` (0, 0, 1; xe ví dụ không tô được); Playwright `tests` T07 |
| T08 | Đạt (máy) · chờ thủ công (iPhone) | Playwright `tests` T08: zoom rồi xoay, vùng chạm lệch ≤ 2 px |
| T09 | Đạt | Vitest `scoring` T09; Playwright `tests` T09 |
| T10 | Đạt | Vitest `scoring` T10; Playwright `tests` T10 (giữ phần dở qua tải lại, chỉ chấm khi nộp) |
| T11 | Đạt | Vitest `scoring` T11, `content.test` (M2 không có task này); Playwright `tests` T11 |
| T12 | Đạt | Playwright `tests` T12 |
| T13 | Đạt | Vitest `content.test` (thứ tự đề); Playwright `tests` T13 |
| T14 | Đạt | Playwright `tests` "§2 step 7 and T14": 2/4 phần cây |
| T15 | Đạt | Playwright `tests` T15; `results` "Check your answers" (không có kết quả sớm, không hé đáp án) |
| T16 | Đạt | Playwright `exam` T16 (hạn ban đầu qua Home và tải lại; No timer không tự nộp) |
| T17 | Đạt | Playwright `exam` T17 ×3 (hộp xác nhận, đổi người, đóng rồi mở sau hạn) |
| T18 | Đạt | Vitest `attempts` T18; Playwright `exam` T18 |
| T19 | Đạt | Vitest `scoring` T19; Playwright `results` T19: lần đầu hai dòng "Well done!" có tranh, lần sau hai dòng "Answer · …", không chữ chờ kiểm tra, "Speaking · Not assessed" |
| T20 | Đạt | Playwright `tests` "§2 steps 3–5 and T20", `exam` T20; `results` (Nắng không thấy lượt của Mây) |
| T21 | Đạt | Vitest `storage`, `attempts` (P15, P16); Playwright `foundation` + `results` (hết dung lượng → cảnh báo và Save again; hai tab không ghi đè; dữ liệu lỗi được giữ riêng) |
| T22 | Đạt (máy) · chờ thủ công (cảm ứng thật) | Playwright `tests` T22 (bàn phím), bố cục bốn khung hình cho Garden, Get ready, một ý mỗi dạng, Check, Results, My results với "Minh Nguyệt" (không cuộn ngang, nút ≥ 48 px); rà chữ en-GB trong mã |
| T23 | Đạt | Playwright `results` "§5.2 Mock Test 1 … T23": đổi `contentVersion`, chữ một dòng và điểm trong bản ghi → hiện đúng bản ghi; đường dẫn tranh sai → tranh ẩn, chữ còn đủ. Phase 1: P17 |
| T24 | Đạt | Playwright `results` T24: đúng hết 48/48, sai hết "48 to practise · 0 skipped", trống hết "48 skipped", 20 đúng 10 sai 18 trống; mọi bản ghi đúng + sai + trống = 48, mẫu số Listening 10, Reading & Writing 38. Vitest `scoring` cho quy đổi /10 mọi tử số của 10, 33, 38 |

§5.2 trên màn hình: Playwright `results` — Mock 1 39/48 ("Listening 8/10 · 8.0/10", "Reading & Writing 31/38 · 8.2/10", "Practice scores only."), Mock 2 41/43 ("9.7/10", "Speaking · Not assessed"), Science 24/30 (ba phần, không "/10"). Bản ghi Phase 1 (`subjects`, không `title`/`mode`) vẫn hiện "English 0/11 · Science 2/4".

## Điều kiện chuyển Phase 3 (PHASE-2 §9)

| Điều kiện | Trạng thái |
|---|---|
| Cả ba đề làm và mở lại được | Đạt (Playwright `tests` đi trọn Science 30/30, Mock 1 48/48; `results` mở lại từ My results) |
| Không còn lỗi chấm sai hoặc mất bài | Đạt trên máy (T09–T14, T16–T19, T21, T23, T24) |
| Phần chưa có khóa được ghi rõ | Đạt: Speaking Mock 2 "Not assessed"; không còn câu "Check together" |
| Đồng hồ và âm thanh đạt kiểm thử thiết bị thật | Chờ thủ công (task 4.4, iPhone Safari) |
| Bé tự hoàn thành ít nhất một task mỗi dạng | Chờ thủ công (task 4.4) |

## Phát hành

- `dist/content/` có đúng 77 tệp, khớp từng đường dẫn mà bốn tệp nội dung dùng (`discovery-garden/`, `mock-test-1/`, `mock-test-2/`, `science-mini-test/`, `sound-check.mp3`); không có tệp thừa, không PDF/DOCX/MD, không gì từ `docs/`. `robots.txt` chặn tất cả.
- `scripts/deploy.sh` (19/12/2026): **không chạy được** — `network proxy-net declared as external, but could not be found`. Docker đang dùng context `colima`, không có container `nginx-proxy-manager` hay mạng `proxy-net`; context `default` không có daemon. Không sửa vòng: cần phụ huynh bật lại stack proxy (hoặc chọn đúng Docker context) rồi chạy lại `scripts/deploy.sh`.
- `scripts/deploy.sh --check https://junior-elearning.thanhvu.work`: 13/13 PASS, nhưng là bản cũ (Phase 1): `/content/mock-test-1/task-1.mp3` trả 404, nên kiểm tra 200 `audio/mpeg` và 206 cho tệp này chưa đạt. Chạy lại sau khi deploy được.
