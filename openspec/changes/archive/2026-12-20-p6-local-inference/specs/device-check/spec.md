# Spec Delta

## ADDED Requirements

### Requirement: Dòng Speaking model
Khi feature flag bật, Device check MUST có dòng "Speaking model" ghi "Pass" khi gói model đã chọn Ready offline, "Check manually" khi chưa tải; khi flag tắt, dòng này MUST NOT hiện.

#### Scenario: Chưa tải model
- **WHEN** flag bật và chưa tải model
- **THEN** dòng "Speaking model" ghi "Check manually" và "Not downloaded"
