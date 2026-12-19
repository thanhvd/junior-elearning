# Spec Delta

## MODIFIED Requirements

### Requirement: Bản đồ Garden Quest
Màn bản đồ SHALL hiện bản đồ minh hoạ với 7 điểm theo thứ tự đặt tại vị trí của thiết kế; mỗi điểm có icon chặng, số (hoặc dấu ✓ khi đã chốt), tên chặng và trạng thái bằng chữ: "Not started", "x/N answered" (chặng 1–5), "x/N done" (chặng 6–7) hoặc "Finished". Một điểm MUST được đánh dấu "Next" bằng vòng viền và chữ, không chỉ bằng màu. Chạm điểm chưa chốt MUST mở chặng đó; chạm điểm đã chốt MUST mở kết quả chặng; khi chưa có hành trình, các điểm MUST không bấm được. Cạnh bản đồ MUST có thẻ chặng tiếp theo (thẻ tiếp tục, có "Start quest" khi chưa có hành trình) và thẻ "My garden" ghi số hạt, hoa, sticker, có nút "See my garden" mở màn My garden và nút "My review list · {n}". Phần đầu màn MUST chỉ có "My results" và "Home"; "How to play" ở chân bản đồ mở hộp hướng dẫn; "Report" mở từ Parent Hub.

#### Scenario: Thứ tự bất kỳ
- **WHEN** Mây mở chặng Science trước Listening và làm 4 ý
- **THEN** bản đồ ghi Science "4/30 answered", Listening "Not started"

#### Scenario: Điểm đã chốt
- **WHEN** Mây chạm điểm Listening đã "Finished"
- **THEN** kết quả chặng Listening mở ra, không có ô nào sửa được

#### Scenario: Đầu bản đồ trên điện thoại
- **WHEN** Mây mở bản đồ ở khung 360 × 740
- **THEN** phần đầu màn có đúng hai nút "My results" và "Home", bảy điểm đều nằm trong bản đồ, mỗi điểm rộng và cao tối thiểu 48 px, và trang không cuộn ngang

#### Scenario: Chưa có hành trình
- **WHEN** hồ sơ mới mở bản đồ
- **THEN** bảy điểm ghi "Not started" và không bấm được, thẻ chặng tiếp theo ghi "Stage 1 of 7", "Listening" và có nút "Start quest"

#### Scenario: Thẻ My garden trên bản đồ
- **WHEN** Mây có 2 hạt, 1 hoa và 3 thẻ trong danh sách ôn
- **THEN** thẻ My garden ghi 2 Seeds, 1 Flowers, 0 Stickers và nút "My review list · 3" mở My review list
