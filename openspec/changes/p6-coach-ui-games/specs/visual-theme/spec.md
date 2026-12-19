# Spec Delta

## ADDED Requirements

### Requirement: Giao diện Coach theo PHASE-6.html
Các màn Speaking Coach MUST dùng token, thành phần và trạng thái tương tác của `docs/PHASE-6.html` (lớp `.p6`): nút gốc 48 px bo 16, hover sáng .97 và nâng 1 px, nhấn hạ 1 px, focus viền 3 px `#3473d1`, `.primary` gradient xanh, sóng `.wave` và spinner, bố cục hai cột và các breakpoint 850/470 px; giảm chuyển động (hệ điều hành hoặc cài đặt app) MUST tắt animation và transition.

#### Scenario: Probe trạng thái
- **WHEN** chạy `npm run compare -- p6-ready --probe`
- **THEN** style của `.primary`, `.secondary`, `.plain`, `.option` ở rest/hover/active khớp prototype

#### Scenario: Giảm chuyển động
- **WHEN** cài đặt Motion là "reduce" và bé đang thu
- **THEN** sóng không chuyển động
