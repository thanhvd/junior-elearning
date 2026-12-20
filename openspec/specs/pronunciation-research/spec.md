# pronunciation-research Specification

## Purpose

Nghiên cứu đánh giá phát âm (PHASE-6 §10, mốc 6.8) nằm ngoài app và ngoài release, trong `research/pronunciation/`: app không có điểm phát âm hay công tắc Experimental cho tới khi report có bằng chứng đạt ngưỡng D6 trên giọng trẻ em và chủ dự án duyệt một change mới.

## Requirements

### Requirement: Nghiên cứu phát âm nằm ngoài release
Code, dữ liệu và prototype nghiên cứu phát âm MUST nằm trong `research/pronunciation/` và MUST NOT được đưa vào `src/`, `dist/` hay asset manifest; âm thanh giọng thật MUST NOT được commit hay gửi khỏi máy.

#### Scenario: Build release
- **WHEN** chạy `npm run build` và `npm run release-check`
- **THEN** `dist/` không chứa tệp nào của `research/`

### Requirement: Không có điểm phát âm khi chưa có bằng chứng
App MUST NOT hiện điểm hay nhận xét phát âm, và MUST NOT dùng xác suất của Whisper làm điểm phát âm; dòng Setup "Pronunciation assessment" MUST giữ nhãn "Planned research" cho tới khi một change mới được duyệt dựa trên report nghiên cứu.

#### Scenario: Mở Setup
- **WHEN** phụ huynh mở Speaking Coach setup
- **THEN** dòng "Pronunciation assessment" có chữ "Requires a validated acoustic model." và nhãn "Planned research", không có công tắc

#### Scenario: Thẻ Repeat After Me
- **WHEN** bé nói lại một từ P5B
- **THEN** app chỉ kiểm từ đã nhận diện và cho nghe lại, không có điểm âm vị hay phần trăm

### Requirement: Bằng chứng tối thiểu để mở Experimental
Một âm MUST chỉ được đề xuất cho phản hồi Experimental khi report có số đo trên held-out giọng trẻ em có nhãn của người nghe có năng lực (không dùng TTS làm chuẩn), gồm false mispronunciation, precision theo âm, mẫu số và độ lệch giữa nhóm giọng, cùng số đo chạy cục bộ trên thiết bị đích; tính năng MUST tắt mặc định và chỉ bật khi phụ huynh chủ động bật.

#### Scenario: Thiếu mẫu
- **WHEN** một âm có ít hơn số mẫu tối thiểu ghi trong design
- **THEN** report ghi "Pilot insufficient" cho âm đó và không đề xuất mở
