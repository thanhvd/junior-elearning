# Spec Delta

## ADDED Requirements

### Requirement: Gói Coach dùng offline
Khi phụ huynh đã tải model, service worker MUST trả các tệp `/models/` và `/assets/speaking/` từ Cache Storage khi không có mạng; bản app mới cài đặt MUST tự lưu chunk Coach của chính nó nếu máy đã có gói model; service worker MUST NOT xoá gói model.

#### Scenario: Mở lại offline
- **WHEN** model đã Ready, máy mất mạng và trang được tải lại
- **THEN** Coach nhận dạng được bằng gói đã lưu

#### Scenario: Deploy mới khi đã tải model
- **WHEN** một bản mới được deploy và thiết bị có mạng tải lại trang
- **THEN** chunk Coach của bản mới được lưu, gói model cũ vẫn dùng được

### Requirement: Ready offline tính cả Coach
Khi có hồ sơ bật Coach trên máy, trạng thái "Ready offline" MUST chỉ hiện khi gói model đã chọn, runtime WASM và chunk Coach cũng đã lưu và khớp SHA-256.

#### Scenario: Coach bật nhưng chưa tải model
- **WHEN** một hồ sơ bật Coach và model chưa tải
- **THEN** Device check không báo "Ready offline"
