# Spec Delta

## ADDED Requirements

### Requirement: Bộ đề mới trong Parent Hub
Overview, Results và Review plan của Hub SHALL hiện tên phần bộ đề mới ("Mock Test N · English/Science/Speaking") với ngày giờ và tiến độ; Hub MUST NOT mở đáp án của phần đang làm và MUST NOT hiện điểm gộp giữa các phần.

#### Scenario: Overview khi đang làm
- **WHEN** Mây đang làm dở `mock-test-6-science` và bố mẹ mở Overview
- **THEN** dòng "Mock Test 6 · Science · x/30 answered" hiện, không có đáp án
