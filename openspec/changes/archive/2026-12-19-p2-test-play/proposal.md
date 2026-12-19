# Proposal

## Why

Sau `p2-test-content`, ba đề đã có dữ liệu và hàm chấm nhưng bé chưa mở được. Change này cho bé chọn đề, làm đủ 121 ý bằng chạm và gõ, đi lại giữa các task, soát bài và nộp. Đồng hồ, kiểm tra loa và âm thanh trọn bài để sang `p2-exam-conditions` để change này đủ nhỏ và kiểm thử được bằng Playwright không cần âm thanh.

Tương ứng task 2.3 (phần thẻ đề, mở lại lượt), 2.5 (phần thao tác nghe trên tranh), 2.6, 2.7 và phần soát/nộp của 2.8 trong `docs/PHASE-2.md` (ước lượng 8–10 giờ). Phụ thuộc `p2-test-content`.

## What Changes

- Garden (màn chính của hồ sơ) có thêm khối **Practice tests** với ba thẻ: Mock Test 1, Mock Test 2, Science Mini Test; mỗi thẻ ghi số câu, thời lượng, và "x/N answered · Continue" khi có bài dở. Mỗi hồ sơ có tối đa một bài dở cho mỗi đề, có thể dở cả ba đề cùng lúc.
- Chạm thẻ đề chưa có bài dở: bắt đầu lượt không giờ ngay (màn Get ready thêm ở change sau). Có bài dở: mở đúng chỗ đã dừng.
- Màn làm bài dùng chung khung Stage: dòng đầu "Mock Test 1 · Listening · Task 2", tiến độ "x/48", tên task in trên đề, bộ chuyển câu, câu hướng dẫn, dòng ví dụ, nút **Back**, **All tasks**, **Clear** (cho dạng chọn và gõ), **Next** / **Next task** / **Check my work**, nút **Home**.
- Ba dạng tương tác mới: chọn một phương án (tranh riêng, tranh chung, chữ; nối hỏi–đáp báo phương án đã dùng ở câu nào), gõ chữ (điền chữ thiếu theo mẫu, gõ từ có ngân hàng từ chỉ để đọc), xếp thẻ nhiều ý (xếp chữ có ô gạch nối cố định, xếp cụm từ thành câu). Nối tên và tô màu của Phase 1 dùng cho bốn bài nghe, kể cả ví dụ in sẵn trong tranh.
- Màn soát bài (**Check your work**) liệt kê task theo số thứ tự liên tục với số ý đã làm, chạm để về ý trống đầu tiên; **Finish test** mở hộp xác nhận **Finish test?** với số ý còn trống, **Finish** và **Go back**. Áp dụng cho cả Discovery Garden (một luồng nộp duy nhất).
- Kết quả và "Continue/Try again" làm việc theo đúng đề của lượt đang xem.

## Capabilities

### New Capabilities
- `interactions/choice`: chọn một phương án cho mỗi ý (✓/✗, YES/NO, chọn từ, nối hỏi–đáp, L/N, A/P, Yes/No, Loud/Quiet, tính chất).
- `interactions/write`: gõ chữ thiếu theo mẫu và gõ từ có ngân hàng từ.

### Modified Capabilities
- `attempt-session`: Garden có khối Practice tests; khung màn làm bài có Back, All tasks, Clear, Home và dòng đầu theo phần/task; Next ở ý cuối mở màn soát bài.
- `attempt-submission`: màn soát bài "Check your work" theo task và bước xác nhận "Finish test?" trước khi nộp.
- `interactions/spell`: nhiều ý mỗi task, ô cố định cho ký tự không phải chữ, chế độ xếp cụm từ thành câu.
- `results-history`: "Continue" / "Try again" ở màn kết quả theo đề của lượt đang xem.

## Impact

- Mã: `src/App.tsx` (nhiều đề, bản nháp theo đề), `src/screens/Garden.tsx`, `Stage.tsx`, `games.tsx` (Choice, Write, Spell nhiều ý), `Results.tsx` (CheckAnswers, hộp xác nhận), `src/styles.css`, e2e mới `e2e/tests.spec.ts`; sửa kịch bản e2e Phase 1 ở chỗ nộp (thêm bước xác nhận) và ý cuối.
- Không thêm phụ thuộc, không thêm khóa lưu trữ (dùng `…:draft:{testId}` và `…:attempt:{attemptId}` sẵn có).
- Không deploy riêng change này: bài nghe chưa có âm thanh cho tới `p2-exam-conditions`.
- Ca nghiệm thu: PHASE-2 §2 bước 3–7 (trừ đồng hồ), T06, T07 (thao tác), T08, T09, T10, T11, T12, T13, T14, T15, T20 (phần bài dở), T22 (một phần).
- Ngoài phạm vi: màn Get ready, chế độ 40 phút, kiểm tra loa, trình phát trọn bài, kết quả theo phần đầy đủ và lịch sử theo đề.
