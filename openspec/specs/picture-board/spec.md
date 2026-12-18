# picture-board Specification

## Purpose

Hiển thị tranh đề với các vùng chạm, đường nối và lớp màu luôn bám đúng vật thể ở mọi kích thước màn hình, mức phóng to và hướng xoay, để bé không bao giờ bị chấm sai vì tranh co giãn.

## Requirements

### Requirement: Vùng chạm bám tranh
Mỗi vùng chạm SHALL được đặt theo tỉ lệ tọa độ của tranh, nên tâm vùng chạm MUST trùng vị trí vật thể ở mọi kích thước hiển thị, mức phóng to và sau khi xoay màn hình.

#### Scenario: Đổi kích thước và xoay (P09)
- **WHEN** khung hình đổi từ 390 × 844 sang 844 × 390
- **THEN** tâm mỗi vùng chạm vẫn nằm ở cùng tỉ lệ của tranh, sai lệch không quá 2 px

### Requirement: Vùng chạm đủ lớn và không chồng nhau
Mỗi vùng chạm có thể bấm SHALL rộng và cao ít nhất 48 px. Khi tranh quá hẹp làm hai vùng chạm chồng lên nhau, tranh MUST tự hiển thị rộng hơn khung và cuộn ngang bên trong khung tranh, không làm cả trang cuộn ngang.

#### Scenario: Tranh lorry trên điện thoại hẹp
- **WHEN** mở Listen and Colour ở khung 360 × 800
- **THEN** không có hai vùng chạm nào chồng nhau, khung tranh cuộn ngang được và trang không cuộn ngang

### Requirement: Phóng to và thu nhỏ
Khung tranh SHALL có nút "Zoom in" / "Zoom out". Khi phóng to, tranh, vùng chạm, đường nối và lớp màu MUST cùng phóng to; câu trả lời không đổi.

#### Scenario: Phóng to rồi chạm
- **WHEN** bé bấm "Zoom in", cuộn tranh và chạm một vùng
- **THEN** đúng vùng đó nhận thao tác và mọi đường nối, lớp màu vẫn bám vật thể

### Requirement: Dùng được không cần kéo thả
Mọi vùng chạm SHALL là nút bấm được bằng chạm, chuột, Enter hoặc Space, có nhãn hỗ trợ đọc màn hình tiếng Anh không làm lộ đáp án, và vị trí đang chọn MUST hiển thị rõ khi dùng bàn phím.

#### Scenario: Chỉ dùng bàn phím (P18)
- **WHEN** bé dùng Tab để đến một vùng chạm và nhấn Enter
- **THEN** vùng đó nhận thao tác giống như khi chạm, và vùng đang được chọn có viền focus nhìn thấy

### Requirement: Ví dụ hiển thị nhưng không bấm được
Ví dụ của nhóm SHALL hiển thị trên tranh với nhãn "Example" và MUST không phải là vùng chạm.

#### Scenario: Xe ví dụ
- **WHEN** mở Listen and Colour
- **THEN** xe cạnh cây hiển thị màu red với nhãn "Example" và không bấm được
