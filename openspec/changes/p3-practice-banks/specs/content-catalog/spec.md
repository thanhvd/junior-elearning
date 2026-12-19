# Spec Delta

## MODIFIED Requirements

### Requirement: Kiểm tra nội dung chặn build
Bước build SHALL chạy kiểm tra nội dung (ba đề, Discovery Garden và mọi lượt dựng từ ngân hàng luyện tập) và MUST thất bại khi có mã trùng, thiếu tệp tranh hoặc âm thanh, tọa độ ngoài 0..1, đoạn audio có `start` ≥ `end`, đáp án tham chiếu mã không tồn tại, ví dụ được tính điểm, một ý đóng không có đúng một đáp án, phương án đáp án không nằm trong các phương án hiển thị, ý chọn nhiều có một phần khóa không nằm trong phương án hoặc có ít hơn hai phần, mẫu chữ thiếu không khớp đáp án, thẻ không ghép được đúng đáp án, một tệp trong thư mục tài nguyên nội dung không được bộ nội dung hay ngân hàng luyện tập nào dùng, hoặc Discovery Garden thiếu một trong bốn dạng bài.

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

#### Scenario: Khóa chọn nhiều ngoài phương án
- **WHEN** ý chọn nhiều S2C-01 có khóa "radio + television" trong khi phương án là radio, handbell, mobile phone, drum
- **THEN** build dừng với thông báo nêu mã ý

#### Scenario: Tranh luyện tập được dùng
- **WHEN** thư mục tài nguyên có tranh của thẻ PW01-02 và ngân hàng Speaking tham chiếu tranh đó
- **THEN** kiểm tra tệp thừa không báo lỗi cho tệp này
