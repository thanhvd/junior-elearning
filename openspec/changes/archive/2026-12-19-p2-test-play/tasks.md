# Tasks

## 1. App nhiều đề và khối Practice tests (2–2,5 giờ)

- [x] 1.1 Đổi `App.tsx` theo design D2 (`drafts` theo `testId`, `testId` đang mở, `enter` đọc và nâng cấp bản nháp cả bốn bộ, `openTest`, Results/Try again theo `record.testId`); xác nhận `tsc -b` và toàn bộ e2e Phase 1 vẫn qua (chưa đổi giao diện)
- [x] 1.2 Thêm khối "Practice tests" vào Garden (ba thẻ, số câu, "40 min or no timer" / "No timer", "x/N answered" + "Continue"); xác nhận e2e: hồ sơ mới thấy 48, 43, 30 câu; chạm Mock Test 1 mở task 1 câu 1 và tạo đúng khóa `hk1:v1:{id}:draft:mock-test-1`; T20 (dở cả ba đề → ba thẻ "3/48", "2/43", "4/30 answered", Continue mở đúng chỗ; Nắng không thấy bài dở của Mây)

## 2. Khung màn làm bài và soát bài (2–2,5 giờ)

- [x] 2.1 Đổi `Stage.tsx` theo design D3 (dòng đầu theo đề, "x/N", dòng ví dụ, `questionCount`, Back / All tasks / Clear / Next / Next task / Check my work, Home); xác nhận e2e: "Mock Test 2 · Reading & Writing · Task 3" và "x/43"; Back ở câu 1 task 3 Mock 1 mở câu 5 task 2; câu cuối Science có "Check my work" và mở Check không tạo bản ghi
- [x] 2.2 Đổi `CheckAnswers` và thêm bước "Finish test?" theo design D5; sửa kịch bản e2e Phase 1 (thêm bước xác nhận, chữ mới, "Home", Next câu cuối); xác nhận e2e: Discovery Garden 7/15 hiện bốn dòng đánh số và "8 left. Tap a task to go back."; Mock 1 với 3 ý hiện 9 dòng và "45 left."; T15 (Finish test → Go back → sửa một ý → chưa có khóa `attempt:*`, ý sửa được lưu); P14 bấm Finish hai lần vẫn một bản ghi

## 3. Dạng chọn phương án (1,5 giờ)

- [x] 3.1 Làm thành phần Choice theo design D4 (tranh ý hoặc tranh chung có Zoom, prompt, phương án, Clear, `unique` với "Used in question n" / "That answer is in question n." / "Go to question n", nhãn Tick/Cross); xác nhận e2e: §2 bước 6 (M2.R3 câu 3 ✗, câu 5 ✓, nộp → hai ý Correct), T12 (M2.R5 chọn "There are four." ở câu 3 rồi chạm ở câu 1 → không đổi, nút Go to question 3 mở câu 3; "Yes, I am!" không có trong nút), T13 (5 câu YES/NO Mock 1 đều tranh bãi biển, Mock 2 đều tranh nông trại), đổi rồi Clear không hiện đúng sai; Science L/N, Loud/Quiet (không tranh) chọn được

## 4. Dạng gõ chữ và xếp thẻ nhiều ý (2 giờ)

- [x] 4.1 Làm thành phần Write theo design D4 (mẫu từng ô, "Type only the missing letters.", ô nhập lọc chữ, ngân hàng từ tĩnh, nhãn "Missing letters" / "Your word", scrollIntoView); xác nhận e2e: T10 (gõ "o" cho `b__ts`, tải lại → "b o _ t s", chưa đánh dấu đã làm; gõ thêm "o" → đã làm; gõ sai rồi sửa chỉ lưu giá trị cuối), "o-o!" → "oo", chạm chữ "wood" trong ngân hàng từ không điền gì, ở 360 × 800 ô nhập nằm trong vùng nhìn thấy khi focus
- [x] 4.2 Đổi Spell sang nhiều ý (ô cố định cho dấu gạch, chế độ `words`, Start over theo ý); xác nhận e2e: T09 (M1.R2.02 có 7 ô với dấu gạch cố định và 6 thẻ; `tent` gỡ t đầu rồi chạm lại → e, n, t, t; M2 `tractor` xếp đủ), T11 (M1.R5.04 → "Can you throw a ball?", "a ball?" là một thẻ; M1.R5.05 dấu ? đứng sát), §2 bước 4 (Mây xếp d, u → Home → tạo Nắng → Nắng không thấy bài dở → Mây Continue Mock 1 còn d, u), P04 và P10 của Phase 1 vẫn qua

## 5. Bài nghe trên tranh cho đề (1 giờ)

- [x] 5.1 Cho Match/Colour nhận ví dụ in sẵn (chip "Nick · Example" khóa, không dấu trên tranh; colour chỉ dòng ví dụ) và kiểm tra vùng chạm tranh đường phố, tranh đồ vật theo `minBoardWidth`; xác nhận e2e: §2 bước 3 (Mock 1 câu 1 chọn Alice rồi chạm người E (bạn váy đỏ; chữ cái theo thứ tự trái sang phải), tô cặp red, hai ý đã làm, không hiện đúng sai), T06 (chọn Bill và nối sai người được nhận, chip Nick không bấm được), T07 phần thao tác ở M2.L2 (xe trên cây tô được, không tự tô), T08 (Zoom in rồi xoay 844 × 390 → tâm vùng chạm lệch ≤ 2 px) cho tranh đường phố; T14 (Science nhãn cây: hai đúng hai đảo → sau khi nộp Living things có 2/4 ở task nhãn cây)

## 6. Kiểm tra tích hợp

- [x] 6.1 E2e đi trọn Science 30/30 và Mock 1 48/48 chỉ bằng giao diện (Chromium + WebKit), §2 bước 5 (3/48, 45 skipped, Listening 2/10, Reading & Writing 1/38) và bước 7 (Science nhãn cây → 4/30, Living things 4/9, Sound 0/11, Materials 0/10); bố cục bốn khung hình cho một ý mỗi dạng mới (không cuộn ngang, nút chính thấy được) và T22 bằng bàn phím cho một ý choice và một ý write; rà chữ giao diện mới là en-GB; `npm run build` qua
- [ ] 6.2 **Thủ công, không chặn:** thử trên iPhone Safari qua LAN một ý mỗi dạng mới (chọn, điền chữ với bàn phím iOS, xếp chữ, xếp câu, YES/NO có Zoom) và mở lại bài dở sau khi đổi hồ sơ; ghi kết quả và thiết bị vào cuối tệp này
