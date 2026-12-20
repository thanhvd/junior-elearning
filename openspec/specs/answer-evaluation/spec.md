# answer-evaluation Specification

## Purpose
Bộ chấm Speaking (Phase 6): chuẩn hoá có kiểm soát và hàm thuần `evaluate(evidence, rubric, context)` tách content và grammar, giữ phủ định, slot và ranh giới token; policy guard chỉ cho kết quả tự động khi rubric đã duyệt, lớp thiết bị autoEligible và cohort model + họ câu + thiết bị cho phép, còn lại "I couldn't check that."; lời phản hồi English lấy từ catalog §3.4, không điểm, không phát âm.

## Requirements

### Requirement: Bộ chấm thuần
`evaluate(evidence, rubric, context)` MUST là hàm thuần (không DOM, worker, storage, thời gian hay thứ tự bấm) trả `SpeakingAssessment` với `verdict`, `scope`, `content`, `grammar` tách riêng, `reasonCodes`, `matchedConceptIds`, `feedbackKey` và `pronunciation: null`.

#### Scenario: Cùng đầu vào
- **WHEN** gọi `evaluate` hai lần với cùng evidence, rubric và context
- **THEN** kết quả giống hệt nhau

### Requirement: Phủ định, slot và khái niệm khác nhau
Bộ chấm MUST giữ phủ định, vai, thứ tự slot và ranh giới token; khái niệm trong mệnh đề phủ định MUST NOT được tính; alias lặp lại MUST NOT được đếm thành khái niệm khác.

#### Scenario: Phủ định
- **WHEN** P2C-01 nhận "Not red, blue"
- **THEN** kết quả không phải verified

#### Scenario: Đảo nhóm
- **WHEN** P5D-01 nhận "Two in A and one in B"
- **THEN** kết quả không phải verified

#### Scenario: Khái niệm lặp
- **WHEN** PC3-01 nhận "Wood, wood, glass, paper"
- **THEN** có 3 khái niệm khác nhau và kết quả là partial

### Requirement: Bỏ phiếu trắng thận trọng
Khi evidence không dùng được, câu ngoài tập đã duyệt, tự sửa trái nhau, hay cohort model+rubric+thiết bị chưa được hiệu chỉnh, kết quả MUST là `uncertain`; `retry` MUST chỉ có khi cohort cho phép sau khi đo false rejection; `manual-context` MUST luôn là `parent-required`.

#### Scenario: Chưa có cohort
- **WHEN** chính sách không có cohort cho họ câu và model đang dùng
- **THEN** một câu đúng nhận kết quả `uncertain` với lời "I couldn't check that."

#### Scenario: Im lặng hay ồn
- **WHEN** evidence đến từ bộ fixture im lặng, ồn hay adversarial
- **THEN** không có kết quả verified nào

### Requirement: Lời phản hồi từ catalog
Lời phản hồi MUST lấy từ catalog English (en-GB) đã duyệt theo PHASE-6 §3.4, tối đa một gợi ý chính và một hành động tiếp; MUST NOT có điểm phần trăm, điểm phát âm hay nhận xét âm vị.

#### Scenario: Kiểm catalog
- **WHEN** duyệt mọi `feedbackKey`
- **THEN** mỗi khóa có chữ English, không chứa "%", "score" hay ký hiệu âm vị
