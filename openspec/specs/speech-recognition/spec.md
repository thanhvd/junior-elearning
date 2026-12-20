# speech-recognition Specification

## Purpose
Nhận dạng giọng nói cục bộ của Speaking Coach (Phase 6): một Web Worker chạy Whisper đã pin từ `/models/` của site, không máy chủ, không API key, không gợi ý đáp án cho model; mỗi yêu cầu mang VoiceContext, kết quả muộn/lặp/khác epoch bị bỏ, timeout thì terminate, WebGPU chỉ sau lần chạy thử thật rồi WASM đúng một lần; transcript và âm thanh không vào log, console hay request.

## Requirements

### Requirement: Nhận dạng chạy cục bộ trong một worker
Nhận dạng giọng nói MUST chạy trong đúng một Web Worker với một pipeline Whisper chỉ tiếng Anh đã pin, nạp tài nguyên từ `/models/` của site (`allowRemoteModels = false`), và MUST NOT dùng Web Speech recognition, máy chủ hay API key.

#### Scenario: Nhận dạng một câu
- **WHEN** worker nhận PCM 16 kHz của câu "It's red."
- **THEN** kết quả có `rawText`, model id, revision, phiên bản engine, backend, thời gian xử lý, và mọi request mạng trong lúc đó là cùng origin

### Requirement: Không gợi ý đáp án cho model
App MUST NOT truyền đáp án kỳ vọng, câu mẫu hay prompt có khóa vào model (không `initial_prompt`, không giải mã ràng buộc, không sửa transcript theo câu mẫu).

#### Scenario: Kiểm mã nguồn
- **WHEN** tìm `initial_prompt`, `prompt_ids`, `forced_decoder_ids` trong `src/`
- **THEN** không có kết quả

### Requirement: Kết quả muộn bị bỏ
Mỗi yêu cầu MUST mang `VoiceContext` (requestId, profileId, roundId, itemId, stepId, attemptId, epoch); kết quả có requestId cũ, epoch cũ, lặp lại, hay về sau timeout MUST bị bỏ và MUST NOT được lưu.

#### Scenario: Đổi người chơi khi đang nhận dạng
- **WHEN** bé A đang chờ kết quả và phụ huynh đổi sang bé B
- **THEN** kết quả của A về sau bị bỏ, không hiện và không lưu cho ai

### Requirement: Timeout và hủy
Sau khi model warm, một lần nhận dạng quá 15 giây MUST bị hủy, worker MUST bị terminate và kết quả là lỗi kỹ thuật; Cancel MUST hiện được ngay.

#### Scenario: Worker treo
- **WHEN** worker không trả lời trong 15 giây
- **THEN** worker bị terminate, bé thấy thông báo nói lại hoặc Speak together, lần sau tạo worker mới

### Requirement: Chọn backend bằng suy luận thật
App MUST chỉ dùng WebGPU khi khởi tạo và một lần suy luận thử thành công; khi lỗi, app MUST giải phóng worker rồi thử WASM đúng một lần; lỗi bộ nhớ MUST dẫn tới đề xuất model nhẹ hơn hoặc nói cùng người lớn.

#### Scenario: WebGPU có API nhưng lỗi
- **WHEN** `navigator.gpu` có nhưng tạo thiết bị lỗi
- **THEN** worker được giải phóng và pipeline chạy bằng WASM, chỉ một lần thử lại

### Requirement: Không ghi transcript vào log
Transcript và âm thanh MUST NOT xuất hiện trong console, nhật ký kỹ thuật hay request mạng; nhật ký chỉ ghi mã lỗi, thời lượng và lớp thiết bị.

#### Scenario: Lỗi nhận dạng
- **WHEN** nhận dạng lỗi và nhật ký kỹ thuật đang bật
- **THEN** sự kiện chỉ có mã lỗi, thời lượng, lớp thiết bị; không có chữ đã nghe hay tên bé
