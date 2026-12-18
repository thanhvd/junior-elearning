# interactions/label Specification

## Purpose

Cho bé gắn nhãn từ vào các ô đánh số trên tranh khoa học bằng hai lần chạm, sửa hoặc gỡ từng nhãn, mỗi ô là một ý riêng.

## Requirements

### Requirement: Chọn từ rồi chạm ô
Màn Label the Plant SHALL hiển thị bốn thẻ từ (roots, flower, stem, leaf), tranh cây với bốn ô số và dòng trạng thái. Chạm một ô khi đang cầm từ MUST đặt từ đó vào ô; ô hiển thị số và từ đã đặt.

#### Scenario: Gắn flower vào ô 1
- **WHEN** bé chạm "flower" rồi chạm ô 1
- **THEN** ô 1 hiển thị "flower" và bản nháp lưu ô 1 → flower

#### Scenario: Chạm ô khi chưa chọn từ
- **WHEN** bé chạm ô 2 mà chưa cầm từ nào
- **THEN** dòng trạng thái hiện "Pick a word first." và bản nháp không đổi

### Requirement: Thay và gỡ nhãn
Chạm một ô đã có từ khi đang cầm từ khác SHALL thay từ. Cầm "Rubber" rồi chạm ô MUST gỡ từ khỏi ô đó. Một từ có thể được đặt ở nhiều ô.

#### Scenario: Đảo stem và leaf (P11, phần thao tác)
- **WHEN** bé đặt flower → 1, stem → 2, leaf → 3, roots → 4
- **THEN** bốn ô hiển thị đúng bốn từ đã đặt, màn chơi không báo đúng sai, và Garden ghi Label the Plant 4/4

#### Scenario: Gỡ nhãn
- **WHEN** bé chạm "Rubber" rồi chạm ô 3
- **THEN** ô 3 trống và tiến độ chặng là 3/4

### Requirement: Từ đang cầm được giữ
Sau khi đặt, từ đang cầm SHALL vẫn được giữ cho tới khi bé chọn từ khác, và từ đang cầm MUST NOT được lưu vào bản nháp.

#### Scenario: Đặt một từ vào hai ô
- **WHEN** bé cầm "leaf" và chạm ô 2 rồi ô 3
- **THEN** cả ô 2 và ô 3 hiển thị "leaf"
