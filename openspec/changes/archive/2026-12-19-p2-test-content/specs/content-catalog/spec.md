# Spec Delta

## MODIFIED Requirements

### Requirement: Mỗi ý có nguồn và mã ổn định
Mỗi nhóm và mỗi ý SHALL có mã ổn định, duy nhất trong toàn bộ nội dung, cùng nguồn gồm mã tài liệu (M1, M2, P, S), trang hoặc task và số câu gốc.

#### Scenario: Nguồn của ý gắn nhãn cây
- **WHEN** đọc ý ô 1 của Label the Plant
- **THEN** nguồn là S, trang 17, Mini Test A câu 3

#### Scenario: Nguồn của ý Mock Test 1
- **WHEN** đọc ý M1.R4.01
- **THEN** nguồn là M1, Part 2 Task 4, câu 1

### Requirement: Kiểm tra nội dung chặn build
Bước build SHALL chạy kiểm tra nội dung và MUST thất bại khi có mã trùng, thiếu tệp tranh hoặc âm thanh, tọa độ ngoài 0..1, đoạn audio có `start` ≥ `end`, đáp án tham chiếu mã không tồn tại, ví dụ được tính điểm, một ý đóng không có đúng một đáp án, phương án đáp án không nằm trong các phương án hiển thị, mẫu chữ thiếu không khớp đáp án, thẻ không ghép được đúng đáp án, một tệp trong thư mục tài nguyên nội dung không được bộ nội dung nào dùng, hoặc Discovery Garden thiếu một trong bốn dạng bài.

#### Scenario: Thiếu tệp tranh
- **WHEN** bộ nội dung tham chiếu một tranh không có trong thư mục tài nguyên
- **THEN** build dừng với thông báo nêu mã nhóm và đường dẫn tệp thiếu

#### Scenario: Đáp án trỏ tới người không tồn tại
- **WHEN** một cặp đáp án Listen and Match dùng mã người không có trong danh sách vùng chạm
- **THEN** build dừng với thông báo nêu mã ý lỗi

#### Scenario: Đáp án chọn không nằm trong phương án
- **WHEN** một ý ✓/✗ có đáp án là một chuỗi không nằm trong các phương án của ý
- **THEN** build dừng với thông báo nêu mã ý

#### Scenario: Mẫu chữ thiếu không khớp
- **WHEN** ý điền chữ có mẫu `b__ts` nhưng đáp án là `bats`
- **THEN** build dừng với thông báo nêu mã ý

#### Scenario: Thẻ không ghép được đáp án
- **WHEN** thẻ của ý xếp chữ `tent` chỉ có một chữ t
- **THEN** build dừng với thông báo nêu mã ý

#### Scenario: Tệp tài nguyên thừa
- **WHEN** thư mục tài nguyên nội dung có một tệp mà không bộ nội dung nào tham chiếu
- **THEN** build dừng với thông báo nêu đường dẫn tệp đó

#### Scenario: Thiếu dạng bài trong đề thi thử
- **WHEN** một đề thi thử thiếu một task so với ma trận của đề
- **THEN** build dừng với thông báo nêu đề và số task hoặc số ý sai
