# voice-capture Specification

## Purpose
Lớp micro của Speaking Coach (Phase 6): chỉ mở micro sau khi người dùng chạm trong chế độ người lớn đã bật, chỉ audio; thu, dừng, hủy luôn thả micro; chuyển bản thu sang PCM mono 16 kHz cho Whisper; chặn âm không dùng được trước nhận dạng; nghe lại tạm thời trong bộ nhớ, không lưu hay gửi âm thanh đi đâu.

## Requirements

### Requirement: Micro chỉ mở sau thao tác
App MUST NOT gọi `getUserMedia` khi tải trang, mở bài, hay khi Speaking Coach tắt; quyền micro chỉ được xin khi người dùng chạm "Tap to speak" hoặc "Check microphone" trong chế độ đã được người lớn bật, và chỉ xin audio (không camera).

#### Scenario: Mở bài khi Coach tắt
- **WHEN** Coach tắt và bé mở một thẻ nói
- **THEN** không có yêu cầu quyền micro

#### Scenario: Từ chối quyền
- **WHEN** trình duyệt từ chối quyền hoặc không có micro
- **THEN** app báo lỗi có mã `denied` hoặc `no-microphone`, không tính là câu trả lời sai

### Requirement: Hủy luôn dừng micro
Khi hủy, đổi thẻ, đổi người chơi, ẩn trang hay tắt Coach, app MUST dừng mọi track micro, recorder, hẹn giờ và AudioContext; quyền trả về sau khi đã hủy MUST làm dừng track ngay và MUST NOT bắt đầu thu.

#### Scenario: Quyền trả muộn
- **WHEN** bé chạm "Tap to speak" rồi bấm Cancel trước khi trình duyệt trả quyền
- **THEN** khi quyền trả về, mọi track bị dừng, không có bản thu và không có gì được lưu

### Requirement: PCM 16 kHz mono
Bản thu MUST được ghép đủ dữ liệu sau khi dừng, decode, gộp về mono, đổi mẫu về 16 000 Hz Float32 với mọi mẫu hữu hạn và tối đa 20 giây (320 000 mẫu); blob > 8 MiB MUST bị bỏ với lỗi có mã.

#### Scenario: Thu 48 kHz stereo
- **WHEN** micro thu stereo 48 kHz trong 3 giây
- **THEN** kết quả là mono 16 kHz khoảng 48 000 mẫu

### Requirement: Âm không dùng được không tới ASR
Bản thu 0 byte, toàn số 0 hoặc RMS cả bản thu < −60 dBFS (`silent`), có mẫu không hữu hạn, ngắn hơn 300 ms, hay có tiếng dưới 200 ms (`short`: khung 20 ms có tiếng khi ≥ −60 dBFS và cao hơn sàn phòng — phân vị 10 % — ít nhất 10 dB, nên tiếng ồn đều hay âm đều không tính là tiếng) MUST NOT được gửi tới nhận dạng và MUST cho kết quả kỹ thuật (mời nói lại), không bao giờ là sai. `quiet` (RMS phần có tiếng < −45 dBFS) và `clipped` (≥ 3 % khung có |x| ≥ 0.99) chỉ là cờ đi kèm, không chặn.

#### Scenario: Im lặng
- **WHEN** bé bấm Done sau 3 giây im lặng
- **THEN** không gọi nhận dạng và kết quả là lỗi kỹ thuật "Let's speak again."

#### Scenario: Chỉ có tiếng ồn đều
- **WHEN** bản thu chỉ có ồn trắng hoặc một âm đều, không có khoảng nào nổi hơn sàn 10 dB
- **THEN** kết quả là `too-short` (cờ `short`), không có PCM gửi tới nhận dạng

#### Scenario: Ngưỡng là seed
- **WHEN** benchmark sau đo lại trên giọng thật
- **THEN** các ngưỡng trên (seed đo trên fixture tổng hợp) có thể đổi

### Requirement: Nghe lại tạm thời
Chỉ lần thu mới nhất MAY được nghe lại, từ bộ nhớ; object URL MUST bị revoke khi thu lần mới, rời thẻ, bấm Next hoặc Cancel; bản thu MUST NOT được ghi vào localStorage, Cache Storage, backup hay gửi đi.

#### Scenario: Hear myself rồi Next
- **WHEN** bé nghe lại giọng mình rồi bấm Next
- **THEN** âm dừng, URL bị revoke và không có dữ liệu âm thanh nào được lưu
