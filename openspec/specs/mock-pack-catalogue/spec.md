# mock-pack-catalogue Specification

## Purpose

Khu "New mock tests" trên Practice Tests: thẻ của từng bộ đề mới, panel chọn phần với trạng thái độc lập, và tổng quan kết quả của bộ không cộng điểm giữa các phần.

## Requirements

### Requirement: Thẻ bộ đề
Practice Tests SHALL có khu "New mock tests" dưới ba thẻ gốc, mỗi bộ đã phát hành một thẻ "Mock Test N · {tên}" (ví dụ "Mock Test 3 · School Day") với bìa trang trí, dòng "English · Science · Speaking", "x of 3 parts finished" và nút "Choose a part". MUST NOT hiện mười phần như mười thẻ rời.

#### Scenario: Hồ sơ mới (E01)
- **WHEN** hồ sơ mới mở Practice Tests
- **THEN** thấy ba thẻ gốc và khu "New mock tests" với thẻ "Mock Test 3 · School Day" ghi "0 of 3 parts finished"

### Requirement: Phát hành bộ đề
Một bộ đề SHALL chỉ hiện trong build deploy khi `released: true` trong `packs.json`, cờ chỉ bật sau khi owner duyệt ở cổng `mt37-release`. Kiểm thử MUST thất bại khi một bộ `released` còn fact hoặc tranh `draft` hay track chưa có reviewer. Bộ chưa phát hành chỉ hiện trên dev server hoặc build `VITE_MOCK_DRAFTS=1`; khi không có bộ nào hiện, khu "New mock tests" MUST NOT hiện.

#### Scenario: Bộ 3 còn draft
- **WHEN** build deploy được dựng khi fact của Mock Test 3 còn `draft`
- **THEN** Practice Tests chỉ có ba thẻ gốc, không có "New mock tests"; trên dev server thẻ Mock Test 3 vẫn hiện để thử

#### Scenario: Phát hành khi còn draft
- **WHEN** ai đó đặt `released: true` cho một bộ còn fact draft
- **THEN** `npm test` thất bại và nêu từng fact/tranh/track còn draft

### Requirement: Panel chọn phần
Chạm thẻ bộ SHALL mở hộp thoại có ba dòng: "English · 48 questions · 40 min or no timer", "Science · 30 questions · No timer", "Speaking · 9 cards · With a grown-up". Mỗi dòng có trạng thái "Not started", "In progress" hoặc "Finished" và nút "Get ready"/"Start", "Continue" khi dở, "Results" khi đã nộp. Mở panel MUST NOT bắt đầu đồng hồ.

#### Scenario: Chỉ làm English
- **WHEN** Mây nộp phần English rồi mở lại panel Mock Test 3
- **THEN** English "Finished" có "Results" và "Get ready", Science và Speaking "Not started", dòng tổng "1 of 3 parts finished"

#### Scenario: Phần đang dở
- **WHEN** Mây đã làm 5 ý English có tính giờ rồi mở panel
- **THEN** dòng English "In progress" ghi "5/48 answered · n min left" và nút "Continue" mở đúng chỗ đã dừng

### Requirement: Mở phần bằng luồng sẵn có
English SHALL mở hộp Get ready sẵn có (chọn có/không tính giờ, kiểm loa và tải tranh trước khi bắt đầu đồng hồ); Science mở Get ready không chế độ, không kiểm loa; Speaking mở thẻ đầu tiên. Làm lại tạo lượt mới, lượt cũ giữ nguyên. Không có phần thưởng hay bảng xếp hạng mới.

#### Scenario: Làm lại English (E07)
- **WHEN** Mây bấm "Get ready" ở English đã Finished rồi "Start test"
- **THEN** một lượt mới có attemptId mới và `parentAttemptId` là lượt trước; lượt trước không đổi

### Requirement: Tổng quan kết quả của bộ
Panel SHALL có "See pack results" khi có ít nhất một phần đã nộp. Tổng quan hiện mỗi phần với lượt nộp mới nhất kèm ngày giờ en-GB: English Listening x/10 và Reading & Writing y/38, Science Living things/Sound/Materials, Speaking số thẻ theo mức; phần chưa làm ghi "Not started". MUST NOT cộng điểm giữa các phần hay hiện tổng /87.

#### Scenario: Hai phần ở hai ngày
- **WHEN** English nộp hôm thứ Hai, Science nộp hôm thứ Tư
- **THEN** tổng quan ghi hai ngày riêng, dòng "Each part is a separate try. Scores are not added up." và không có tổng chung

#### Scenario: Other tries
- **WHEN** ở tổng quan Mây bấm "Other tries" của English
- **THEN** My results mở với chip "Mock Test 3 · English" đã chọn, chỉ các lượt English của bộ 3; chip "Mock Test 3" vẫn chọn được

### Requirement: Bố cục và truy cập
Khu bộ đề và panel SHALL dùng đúng thẻ, hộp thoại, nút và trạng thái hover/pressed/focus của Practice Tests và Get ready sẵn có; đích chạm ≥ 48 px; dùng được bằng bàn phím (Esc đóng panel, focus trở về thẻ); ở 390 px các dòng phần xếp dọc không tràn.

#### Scenario: Điện thoại (E14)
- **WHEN** mở panel ở 360×740 với chữ Extra large
- **THEN** ba dòng phần xếp dọc, mọi nút ≥ 48 px và không bị che
