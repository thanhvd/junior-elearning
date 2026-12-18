# interactions/colour Specification

## Purpose

Cho bé nghe rồi tô màu đúng vật trong tranh bằng cách chọn màu và chạm vật, như dạng "Listen and colour" của đề thi, chấm theo vật và màu chứ không theo nét tô.

## Requirements

### Requirement: Chọn màu rồi chạm xe
Màn Listen and Colour SHALL hiển thị bảng 6 màu (purple, yellow, blue, orange, green, pink) mỗi màu có ô màu và tên, nút "Listen", tranh với các xe có thể tô và dòng trạng thái. Chạm xe khi đang cầm màu MUST tô xe đó bằng màu đó; xe đã tô hiển thị cả màu và tên màu.

#### Scenario: Tô xe giữa hai bạn
- **WHEN** bé chạm "Blue" rồi chạm xe giữa cậu bé và cô bé
- **THEN** xe đó hiển thị màu xanh dương kèm chữ "Blue" và bản nháp lưu xe đó → blue

#### Scenario: Chạm xe khi chưa chọn màu
- **WHEN** bé chạm một xe mà chưa cầm màu nào
- **THEN** dòng trạng thái hiện "Pick a colour first." và bản nháp không đổi

### Requirement: Tô lại và xóa màu
Chạm một xe đã tô bằng màu khác SHALL thay màu. Cầm "Rubber" rồi chạm xe MUST xóa màu của xe đó.

#### Scenario: Tô nhầm rồi sửa
- **WHEN** xe trong túi đang là orange, bé chạm "Yellow" rồi chạm lại xe đó
- **THEN** xe trong túi là yellow

#### Scenario: Xóa màu
- **WHEN** xe trong túi đã tô, bé chạm "Rubber" rồi chạm xe đó
- **THEN** xe trong túi không còn màu và tiến độ của chặng giảm 1

#### Scenario: Xóa màu xe trên cây
- **WHEN** xe trên cây đã tô, bé chạm "Rubber" rồi chạm xe đó
- **THEN** xe trên cây không còn màu và tiến độ của chặng không đổi

### Requirement: Màu đang cầm được giữ
Sau khi tô, màu đang cầm SHALL vẫn được giữ cho tới khi bé chọn màu khác, để chạm hai lần liên tiếp không xóa hay đổi gì.

#### Scenario: Chạm đúp
- **WHEN** bé cầm "Pink" và chạm nhanh hai lần vào xe trên tường
- **THEN** xe trên tường là pink

### Requirement: Xe ví dụ và phương án nhiễu
Xe cạnh cây SHALL hiển thị sẵn màu red với nhãn "Example" và MUST không tô được. Xe trên cây MUST tô được như các xe khác.

#### Scenario: Tô xe trên cây
- **WHEN** bé tô xe trên cây màu green
- **THEN** bản nháp lưu xe trên cây → green và màn chơi không báo đúng sai
