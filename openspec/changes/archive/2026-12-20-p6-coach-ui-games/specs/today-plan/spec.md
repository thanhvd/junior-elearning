# Spec Delta

## ADDED Requirements

### Requirement: CTA Speaking từ phiên thật
Khi Coach dùng được, Today/Home MUST hiện "Continue speaking" khi có vòng Coach dở và "Review speaking" khi có thẻ Coach cần ôn (partial, retry, uncertain); khi flag hay consent tắt, MUST NOT hiện CTA AI nào.

#### Scenario: Có vòng dở
- **WHEN** bé đã Save & exit giữa vòng Coach
- **THEN** Today có "Continue speaking" mở đúng vòng đó
