# Proposal

## Why

Phase 1 cần chứng minh bé tự vào đúng hồ sơ, làm dở, tải lại và học tiếp mà không mất bài. Repo mới có tài liệu và nguyên mẫu HTML, chưa có mã ứng dụng. Change này dựng nền (dự án, nội dung, hồ sơ, lưu trữ, lượt học) để hai change sau chỉ việc cắm tương tác và chấm điểm vào.

Tương ứng task 1.1–1.5 trong `docs/PHASE-1.md` (ước lượng 14–20 giờ).

## What Changes

- Khởi tạo React + TypeScript strict + Vite + Vitest + Playwright. Không router, không thư viện state: một giá trị `screen` và `useReducer`. Build tĩnh chạy `vitest run` trước `vite build`.
- `.gitignore` thêm `docs/`. Nội dung JSON trong `src/content/`, tranh và MP3 đã trích trong `public/content/` đều được commit (repo private).
- Script chạy một lần trích 4 tranh (classroom, trucks, goat, plant) và tọa độ `spots` từ `docs/PHASE-1.html`; chép Track 07 và Track 10 nguyên bản từ `docs/mock-test-2/`.
- `src/content/phase1.json`: 4 nhóm bài, 15 ý, nguồn (M2 / P / S + trang, task, câu), tranh, vùng chạm theo tỉ lệ 0..1, audio dạng `{track, start, end}` theo bảng mốc giây ở PHASE-1 §4, đáp án, cờ ví dụ, `contentVersion`. Đáp án ghép tên dạng `name → personId` (cặp), không theo số câu.
- `content.test.ts` kiểm tra: trùng ID, thiếu tài nguyên, tọa độ ngoài 0..1, đáp án sai cấu trúc, ví dụ bị tính điểm, thiếu dạng bài. Không dùng thư viện schema ở Phase 1.
- Bộ UI tối thiểu: nút, thẻ, thanh tiến độ, avatar (Fox, Rabbit, Panda, Cat), hộp thoại, thông báo; hai bố cục (dọc dưới tranh / cạnh tranh); trạng thái tải, trống, lỗi; chạm và bàn phím; vùng chạm ≥ 48 px. Toàn bộ chữ giao diện en-GB.
- Hồ sơ: màn 01 Welcome, 02 Choose a player. Mã hồ sơ ngẫu nhiên, tên chuẩn hóa NFC + trim + gộp khoảng trắng + không phân biệt hoa thường, giữ dấu. Tên trùng gợi ý mở hồ sơ cũ hoặc tạo riêng. Sửa tên giữ mã. Tên hiển thị như văn bản.
- Kho lưu `hk1:v1:*` có `version` và `revision`: ghi sau mỗi thao tác đã xác nhận; lỗi ghi thì cảnh báo, giữ trong bộ nhớ, không xóa lịch sử; tab khác đổi dữ liệu (sự kiện `storage`) thì yêu cầu nạp lại trước khi sửa; bản ghi hỏng hoặc sai phiên bản được cô lập, phần còn lại vẫn mở được.
- Lượt học: màn 03 Garden với Start / Continue / 4 thẻ chặng / tiến độ x/15. Một bản nháp mỗi hồ sơ (`…:draft:discovery-garden`), chuyển chặng và câu, mở lại đúng vị trí. Tải lại không tạo lượt mới. Đổi hồ sơ hoặc về vườn thì lưu trước.

## Capabilities

### New Capabilities
- `player-profiles`: tạo, chọn, đổi, sửa tên hồ sơ; chuẩn hóa và so trùng tên; màn Welcome và Choose a player.
- `device-storage`: hợp đồng khóa `hk1:v1:*`, ghi có phiên bản và revision, xử lý lỗi ghi, nhiều tab, dữ liệu hỏng.
- `content-catalog`: định dạng nội dung bài, nguồn, tài nguyên, vùng chạm theo tỉ lệ, đoạn audio, đáp án, phiên bản và kiểm tra nội dung.
- `attempt-session`: tạo lượt, điều hướng chặng/câu, lưu câu trả lời, tiến độ, mở lại; màn Garden.

### Modified Capabilities
- (none)

## Impact

- Mã mới: toàn bộ `src/`, `package.json`, cấu hình Vite/Vitest/Playwright, `scripts/extract-phase1-assets`.
- Phụ thuộc mới: react, react-dom, typescript, vite, vitest, @playwright/test. Không thêm gì khác.
- Ca nghiệm thu chính: P01, P02, P15, P16 (phần không ghi đè), P19. Một phần P03 và P04 (phần lưu/khôi phục), hoàn tất ở `p1-interactions`.
- Ngoài phạm vi: bốn trò chơi, trình phát audio, chấm điểm, nộp bài, lịch sử (thuộc `p1-interactions` và `p1-scoring-history`). Không import khóa `littleExplorer:*` của nguyên mẫu.
- Điều kiện xong: tạo hồ sơ → bắt đầu lượt → tải lại → mở đúng lượt và vị trí, trên Chrome máy tính và một điện thoại.
