# Nhật ký pilot gia đình — Speaking Coach (tasks 2.2, 4.2, 4.4)

Điền tay. Không ghi tên thật của bé, không dán âm thanh hay chữ bé nói nguyên văn ngoài câu ngắn cần để mô tả lỗi; không commit tệp âm (`test-results/` đã gitignore).

## Đồng ý (trước task 2.2 và 4.2)

> Gia đình đồng ý cho bé dùng Local Speaking Coach trên iPad trong 3–7 ngày và (nếu có) ghi 60–100 câu giọng bé trên máy để đo độ chính xác. Âm thanh chỉ ở trên máy, không gửi đi, không commit, xoá sau khi đo. Dừng bất cứ lúc nào.

| Ngày | Người đồng ý (vai trò) | Phạm vi (pilot / benchmark giọng thật) | Ghi chú |
|---|---|---|---|
| | | | |

## Benchmark giọng thật (task 2.2)

Nhãn kín do người lớn gán trước khi chạy; tách dev / held-out; báo theo họ / model / thiết bị với mẫu số. Ít mẫu hoặc thiếu câu sai → "Pilot insufficient".

| Thiết bị · trình duyệt | Model | Họ | Câu (đúng / sai) | Verified đúng / tất cả | Retry trên câu đúng | Decided / usable | Im lặng/ồn verified | Median / P95 ms |
|---|---|---|---|---|---|---|---|---|
| | | | | | | | | |

## Mỗi ngày (task 4.2)

App: Device check → "Version … · Build …". Một vòng 5–8 thẻ, luân phiên màu/số, từ, tranh, hỏi đáp, Science; không ép bé.

| Ngày | Build | Thiết bị · model | Thẻ (số, trò) | Câu bị hiểu sai (thẻ → kết quả) | Số lần thử lại | Thời gian chờ "Checking…" | Phản hồi khó hiểu | Bé có mệt / chán không | Lỗi (blocker/critical/major) |
|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | |

## Thử rollback (task 4.4)

| Ngày | Bước | Kết quả |
|---|---|---|
| | `enabled: false` → push → deploy → CTA AI biến mất, Phase 1–5 như cũ | |
| | Dữ liệu Speaking còn trong localStorage và tệp sao lưu | |
| | `enabled: true` → push → Speaking report như trước | |
