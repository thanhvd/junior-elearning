# Spec Delta

## ADDED Requirements

### Requirement: Mục Local Speaking Coach
Khi feature flag bật, Parent Hub MUST có mục "Local Speaking Coach" (sau "Practice progress") cho người chơi đang chọn; khi flag tắt, mục này MUST NOT hiện.

#### Scenario: Flag tắt
- **WHEN** flag Speaking Coach tắt
- **THEN** danh sách mục của Hub giống trước Phase 6

#### Scenario: Chưa chọn người chơi
- **WHEN** mở mục khi chưa chọn hồ sơ
- **THEN** mục hiện "Choose a player first."
