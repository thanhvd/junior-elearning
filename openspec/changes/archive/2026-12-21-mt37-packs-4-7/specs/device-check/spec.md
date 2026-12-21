# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Loa và bốn bản nghe`
- TO: `### Requirement: Loa và các bản nghe của đề`

## MODIFIED Requirements

### Requirement: Loa và các bản nghe của đề
Device check SHALL có "Play a test sound" và một khối cho mỗi bản nghe của mọi đề có audio, nhóm theo đề (Mock Test 1, Mock Test 2, rồi Mock Test 3–7 thu gọn mặc định), mỗi khối có tranh của task và nút "Start", "Middle", "End"; metadata chỉ tải khi mở nhóm. Âm chỉ phát sau khi bấm; đổi màn hoặc rời Hub MUST dừng âm. Lỗi tải MUST hiện "This recording didn’t load." và được ghi vào nhật ký.

#### Scenario: Nghe đoạn giữa
- **WHEN** bố mẹ bấm "Middle" ở khối Mock Test 2 Task 2
- **THEN** bản nghe của sân chơi tô xe phát từ khoảng giữa và tranh sân chơi hiện cạnh đó

#### Scenario: Rời Hub khi đang phát
- **WHEN** một bản nghe đang phát và bố mẹ bấm "Parent Hub"
- **THEN** âm dừng

#### Scenario: Mười bốn bản nghe (E13)
- **WHEN** bố mẹ mở nhóm Mock Test 6 trong Device check
- **THEN** hai khối Task 1 và Task 2 của bộ 6 hiện với tranh riêng; tổng cộng 14 khối trên 7 đề, không âm nào chồng nhau
