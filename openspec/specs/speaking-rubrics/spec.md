# speaking-rubrics Specification

## Purpose
Rubric Speaking theo item (Phase 6): mỗi item của inventory 320 thẻ có đúng một rubric có phiên bản, một trong 9 kind và mức auto / language-only / manual, dựng xác định từ bank (`speaking.json`, `science.json`) cộng tệp phủ đã duyệt `src/content/speaking-rubrics.json`; khóa không lấy từ ASR, tên tệp hay lời đọc; rubric draft luôn manual; P1-01 riêng tư không qua ASR; đồ thật, hành động, tranh tự chọn không tự chấm nội dung; build lỗi khi rubric sai.

## Requirements

### Requirement: Mỗi item có rubric phân loại
Mọi item của inventory Speaking MUST có đúng một rubric với `itemId`, `sourceRef`, `rubricVersion`, một trong 9 kind (`exact-concept`, `number`, `closed-polarity`, `personal-pattern`, `ordered-slots`, `concept-set`, `picture-facts`, `role-turn`, `manual-context`), mức `auto`, `language-only` hoặc `manual`, và trạng thái `draft` hoặc `approved`.

#### Scenario: Báo cáo phủ
- **WHEN** chạy test phủ
- **THEN** 100% item có rubric, 15/15 câu PC và 207/207 ô PW có mặt, và không item nào vừa thiếu rubric vừa tự chấm

### Requirement: Rubric dựng từ dữ liệu nguồn
Khóa, số, sự kiện tranh và nhóm khái niệm MUST được suy ra xác định từ bank nội dung hoặc từ tệp phủ đã duyệt có `sourceRef`; MUST NOT lấy từ kết quả ASR, tên tệp, alt text, lời đọc hay câu mẫu đưa qua model; sự thật không có trong dữ liệu (vd màu một tranh) MUST NOT được tự chấm.

#### Scenario: Màu không có trong dữ liệu
- **WHEN** dữ liệu của P3-01 không ghi màu con dê
- **THEN** phần màu của P3-01 không được tự chấm đúng/sai

### Requirement: Rubric chưa duyệt không tự chấm
Rubric `draft` MUST có mức `manual`; build MUST lỗi khi có rubric `draft` mà `auto`, id thiếu/trùng, criteria không khớp kind, hay tham chiếu treo.

#### Scenario: Rubric draft đặt auto
- **WHEN** một rubric `draft` khai mode `auto`
- **THEN** `checkContent` báo lỗi và build dừng

### Requirement: Prompt riêng tư và đồ thật
Câu hỏi tên thật (P1-01) MUST là `manual-context` riêng tư không qua ASR; câu cần nhìn đồ thật, hành động hoặc tranh tự chọn (P5W cục tẩy thật, P5D-03/04, P6-05, PC3-04) MUST NOT tự chấm nội dung.

#### Scenario: PC3-04
- **WHEN** bé chỉ đọc "bend, twist, stretch and compress"
- **THEN** kết quả là Parent check, không verified
