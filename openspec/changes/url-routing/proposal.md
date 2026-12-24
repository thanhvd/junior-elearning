# Proposal

## Why

App không có router: mọi màn hình chỉ là trạng thái trong bộ nhớ, URL luôn là `/`. Tải lại trang (F5, iPad vuốt tải lại, Safari xóa tab nền) làm mất cả màn hiện tại lẫn người chơi đang chọn, bé phải chọn lại tên rồi tìm lại bài. Phụ huynh cũng không gửi được link "mở thẳng bài này" cho người nhà.

## What Changes

- **Mỗi màn có địa chỉ riêng dạng hash** (`/#/learn`, `/#/words`, `/#/tests/m3`, `/#/play/practice-…`, `/#/parent/backup`…). URL đổi theo mỗi lần chuyển màn; máy chủ, service worker và CSP không đổi (máy chủ vẫn chỉ nhận `/`).
- **Tải lại trang giữ nguyên chỗ:** cùng người chơi, cùng màn; bài đang làm mở lại đúng chặng/câu/thẻ từ bản nháp đã lưu (bản nháp đã giữ vị trí, URL không chứa số thẻ).
- **Người chơi không nằm trong URL.** Tab nhớ người chơi đang chọn cho đến khi đóng tab; mở app lần mới vẫn hỏi "Who’s playing today?" như hiện nay.
- **Link chia sẻ được cho trang nội dung:** Learn, Word Garden, Discovery Garden, Practice Tests và bảng một bộ đề, một vòng/bài theo `testId`, bản đồ Garden Quest, Speaking Coach. Mở link trên máy khác: chọn (hoặc tạo) người chơi rồi vào thẳng trang đó.
- **Trang chỉ có trên máy này** (một kết quả, một chặng quest, bộ đề chưa phát hành, bài có bản nháp phiên bản cũ) mở trên máy khác hoặc khi không còn bản ghi: về màn khu vực gần nhất, không báo lỗi, không tạo nội dung mới.
- **Nút Back/Forward của trình duyệt** (và vuốt lùi trên iPad) đi theo các màn đã qua. Lùi giữa bài không mất gì vì bài đã lưu sau mỗi thao tác; đồng hồ bài thi vẫn tính theo hạn giờ.
- **Parent Hub có địa chỉ từng mục** nhưng luôn hỏi cổng phép nhân khi vào bằng địa chỉ (tải lại, link, Back vào Hub). Hộp thoại/menu không có địa chỉ. Mở `/#/coach` không bao giờ tự bật micro.

## Capabilities

### New Capabilities
- `page-urls`: địa chỉ hash của từng màn, đồng bộ URL ↔ màn, tải lại giữ chỗ, link chia sẻ, Back/Forward, địa chỉ không mở được thì về màn khu vực.

### Modified Capabilities
- `player-profiles`: tải lại trang giữ người chơi đang chọn trong tab đó; tab/lần mở mới vẫn hỏi chọn người chơi.
- `parent-hub`: vào một mục Hub bằng địa chỉ thì hỏi cổng trước rồi mở đúng mục đó.

## Impact

- Code: `src/App.tsx` (ghi URL từ trạng thái, đọc URL khi tải và khi Back/Forward, gọi lại các hàm mở màn có sẵn), một module thuần mới cho bảng địa chỉ ↔ màn; nhớ người chơi của tab.
- Không đổi: `deploy/nginx.conf` (vẫn không có SPA fallback, đường dẫn lạ vẫn 404), `public/sw.js`, CSP, khóa localStorage, backup, chấm điểm, nội dung.
- Tests: Vitest cho bảng địa chỉ (hai chiều); Playwright cho tải lại ở từng khu, link trong ngữ cảnh mới, cổng Hub, Back/Forward, chạy cả project `offline`.
- Quyền riêng tư: URL chỉ chứa id nội dung (`testId`, slug mục) hoặc id bản ghi ngẫu nhiên; không bao giờ có tên, `profileId` hay đáp án.
