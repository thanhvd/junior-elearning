# Nghiệm thu Phase 1

Ngày chạy tự động: 19/12/2026, nhánh `p1-scoring-history`. Vitest 66/66. Playwright 78/78 trên Chromium và WebKit (iPad gen 7); 4 ca âm thanh chỉ chạy trên Chromium. `npm run build` qua, bản build không có `__audio` hay "Dev: fill".

## Ca P01–P21

| Mã | Kết quả | Cách kiểm |
|---|---|---|
| P01 | Đạt | Playwright `foundation`: tên rỗng / toàn khoảng trắng |
| P02 | Đạt | Vitest `profiles`, Playwright `foundation`: "Mây", " mây ", Unicode tổ hợp |
| P03 | Đạt | Playwright `interactions` (âm dừng khi đổi hồ sơ, Chromium), `results` (Nắng không thấy lượt của Mây) |
| P04 | Đạt | Vitest `session`, Playwright `interactions`: g, o còn sau khi tải lại, 0/1 |
| P05 | Đạt | Playwright `interactions` (Chromium): đúng đoạn, không phát chồng. Thử tay iPhone ở `p1-interactions` 8.2 |
| P06 | Đạt | Playwright `interactions` (Chromium): chặn MP3 → thông báo, bản nháp không đổi |
| P07 | Đạt | Vitest `scoring` (sai khi chấm), Playwright `interactions` (hướng dẫn đổi) |
| P08 | Đạt | Vitest `scoring`: 0, 0, 1; Playwright `interactions`: xe ví dụ không bấm được |
| P09 | Đạt | Playwright `interactions`: vùng chạm bám tranh sau xoay và phóng to. Thử tay iPhone ở `p1-interactions` 8.2 |
| P10 | Đạt | Vitest `scoring`, Playwright `interactions` |
| P11 | Đạt | Vitest `scoring`, Playwright `results`: Science 2/4, ô 2 và 3 có "Answer ·" |
| P12 | Đạt | Playwright `results`: xem trước không ghi gì, kết quả dùng câu trả lời cuối |
| P13 | Đạt | Vitest `scoring`: 15/15, 0/15 với 15 trống, 7/15 với 8 trống; Playwright `results`: kịch bản §1 qua giao diện |
| P14 | Đạt | Vitest `attempts`, Playwright `results`: bấm đúp → một lượt, tải lại giữ, Try again có mã mới |
| P15 | Đạt | Playwright `foundation` (chơi tiếp khi bị chặn), `results` (nộp khi bị chặn → cảnh báo, Save again) |
| P16 | Đạt | Vitest `attempts`, Playwright `foundation` + `results`: tab B không ghi đè, không nộp trùng |
| P17 | Đạt | Playwright `results`: bản ghi có `contentVersion` cũ hiện đúng chữ và điểm đã lưu |
| P18 | Đạt | Playwright `foundation` + `interactions`: chỉ dùng bàn phím |
| P19 | Đạt | Playwright `foundation`: tên dài và `<`, `>`, `&` |
| P20 | Đạt | Playwright `foundation` + `results`: bốn khung, không cuộn ngang trang, nút ≥ 48 px |
| P21 | Đạt | Rà chữ trong mã và nội dung (en-GB, nhãn đọc màn hình, ngày "19 Dec 2026, 14:05"), Playwright với "Minh Nguyệt", thử tay trên iPhone (task 5.2) |

## Thử trên thiết bị thật (task 5.2)

19/12/2026 · iPhone, Safari, qua LAN. Kịch bản §1, nộp, xem từng chặng, Try again, My results, tải lại: chạy ổn. Đạt.

## Quan sát bé (task 5.3)

_Chờ người dùng ghi: bé có tự bắt đầu, hiểu "chọn rồi chạm", tự sửa một lỗi, nhận ra câu chưa làm / cần luyện; chỗ dừng quá 10 giây._

## Rà PHASE-1 §8

- [x] Bốn dạng chạy trọn lượt trên máy tính và một thiết bị cảm ứng, 15 đáp án đã đối chiếu với tranh và âm thanh. _Máy tính: Playwright. Cảm ứng: iPhone Safari, trọn lượt có nộp (5.2)._
- [ ] Bé hoàn thành ít nhất một câu mỗi trò sau khi xem hướng dẫn. _Chờ 5.3._
- [x] Không mất bài khi chuyển hồ sơ hoặc tải lại, không lẫn kết quả, không phát trùng âm, không chấm sai vì co giãn ảnh. _P03, P04, P05, P09, P14, Vitest `scoring` (chấm không đọc DOM)._
- [x] Các ca P01–P21 có kết quả ghi nhận, không còn lỗi làm sai điểm, mất dữ liệu, chặn hoàn thành hoặc lộ lịch sử chéo. _Bảng trên._
- [x] Có thể thêm bộ câu mới bằng cấu hình dữ liệu và tài nguyên; dạng mới dùng chung điều hướng, lưu và chấm bài. _Nội dung là JSON có `checkContent`; chấm theo `group.type` và `item.ref`; bản ghi lưu chữ nên không phụ thuộc nội dung._
- [ ] Thống nhất cách thể hiện tên, màu, mức phóng to và cách bố mẹ đọc phiếu. _Cần bố mẹ duyệt màn kết quả ở 5.2._
