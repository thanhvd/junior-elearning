# Spec Delta

## MODIFIED Requirements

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
