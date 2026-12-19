# Spec Delta

## MODIFIED Requirements

### Requirement: Bản đồ Garden Quest
Màn bản đồ SHALL hiện 7 điểm theo thứ tự với số, tên chặng, và trạng thái bằng chữ: "Not started", "x/N answered" (chặng 1–5), "x/N done" (chặng 6–7) hoặc "Finished". Một điểm MUST được đánh dấu "Next" bằng viền và chữ, không chỉ bằng màu. Chạm điểm chưa chốt MUST mở chặng đó; chạm điểm đã chốt MUST mở kết quả chặng. Màn MUST có "My review list", "My garden" và đường về Garden, và MUST NOT có quá ba nút ở phần đầu màn; "My results" và "Report" mở từ Garden và Parent Hub.

#### Scenario: Thứ tự bất kỳ
- **WHEN** Mây mở chặng Science trước Listening và làm 4 ý
- **THEN** bản đồ ghi Science "4/30 answered", Listening "Not started"

#### Scenario: Điểm đã chốt
- **WHEN** Mây chạm điểm Listening đã "Finished"
- **THEN** kết quả chặng Listening mở ra, không có ô nào sửa được

#### Scenario: Đầu bản đồ trên điện thoại
- **WHEN** Mây mở bản đồ ở khung 360 × 740
- **THEN** phần đầu màn có đúng ba nút "My review list", "My garden", "Garden" và trang không cuộn ngang
