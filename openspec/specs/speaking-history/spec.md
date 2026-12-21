# speaking-history Specification

## Purpose
Giữ lịch sử nói của Local Speaking Coach theo từng hồ sơ: mỗi lần nói ghi đúng một lần và không bị ghi đè, xác nhận của phụ huynh là bản ghi review riêng giữ nguyên phán định AI, báo cáo Speaking tách từng nguồn đánh giá (AI, chỉ ngôn ngữ, phụ huynh, tự đánh giá, bỏ qua, lỗi kỹ thuật) với mẫu số rõ, chữ nói chỉ lưu khi người lớn bật và xoá được, không bao giờ lưu âm thanh.

## Requirements

### Requirement: Mỗi lần nói được ghi đúng một lần
Một lần nói MUST được commit đúng một lần theo `attemptId` và chỉ khi `VoiceContext` còn hợp lệ (đúng hồ sơ, vòng, thẻ, epoch); kết quả lặp, Next bấm hai lần, kết quả muộn sau đổi người hay tab khác đổi dữ liệu MUST NOT tạo bản ghi thứ hai hay ghi đè bản cũ.

#### Scenario: Next hai lần
- **WHEN** bé bấm "Next →" hai lần liên tiếp
- **THEN** chỉ có một bản ghi cho lần nói đó và vòng tiến một thẻ

#### Scenario: Hai hồ sơ tên giống nhau
- **WHEN** hai hồ sơ "Minh" và "minh " cùng có Coach và kết quả của một bé về muộn sau khi đổi người
- **THEN** kết quả chỉ thuộc đúng `profileId` của lần nói hoặc bị bỏ, không hiện cho bé kia

### Requirement: Báo cáo tách nguồn với mẫu số
Speaking report MUST tách AI verified, language-only, parent/self, uncertain, skipped và lỗi kỹ thuật; MUST ghi mẫu số (vd "2 of 3 checked") và số chưa giải quyết; MUST hiện "Pronunciation: Not available in this version." thay vì một con số; MUST NOT gộp các nguồn thành một điểm hay gọi tỉ lệ AI là "independent".

#### Scenario: Vòng ví dụ §6.3
- **WHEN** vòng có 2 verified, 1 partial, 1 uncertain, 1 skipped
- **THEN** báo cáo ghi "Verified by AI 2", "To practise 1", "Needs a check 1" và "AI-verified answers: 2 of 3 checked · 1 skipped."

### Requirement: Màn Speaking report theo PHASE-6.html
Mục "Speaking report" MUST có các phần tử R01–R14 của `design-inventory.md` (tag, tiêu đề, dòng người chơi, "Speaking settings", ba ô chỉ số, dòng tóm tắt, "Card results" với hàng, badge, ba nút mức, khối Privacy, nút "Clear saved speaking text"), cùng bộ lọc deck/ngày/loại đánh giá và phiên bản model/rubric từng hàng.

#### Scenario: Chưa có thẻ
- **WHEN** hồ sơ chưa nói thẻ nào
- **THEN** màn hiện "No cards yet. Complete a round to see the report."

### Requirement: Phụ huynh xác nhận không xoá nhận xét AI
Chọn "On my own", "With help" hoặc "Needs practice" MUST tạo một bản ghi review mới trỏ tới lần nói gốc; nhận xét AI ban đầu MUST được giữ và vẫn hiện riêng.

#### Scenario: Phụ huynh chọn khác AI
- **WHEN** AI ghi Verified và phụ huynh chọn "Needs practice"
- **THEN** hàng hiện "AI: Verified" và "Parent: Needs practice"; bản ghi lần nói không đổi

### Requirement: Chữ nói an toàn chỉ khi bật
Chữ đã nghe MUST NOT được lưu trừ khi phụ huynh bật "Save speaking text"; khi bật, chỉ prompt đóng trong allowlist với mọi từ thuộc tập từ của rubric mới được lưu, ở khóa `…:speak-text:{attemptId}`; "Clear saved speaking text" MUST chỉ xoá các khóa đó của hồ sơ đang chọn.

#### Scenario: Câu hỏi tên
- **WHEN** "Save speaking text" bật và bé nói ở P1-01
- **THEN** không có chữ nào được lưu

#### Scenario: Xoá chữ đã lưu
- **WHEN** phụ huynh bấm "Clear saved speaking text"
- **THEN** mọi khóa `speak-text:` của hồ sơ biến mất, các bản ghi khác còn nguyên

### Requirement: Hàng báo cáo cho thẻ Coach trong vòng Practice
Speaking report MUST có hàng cho thẻ nói của vòng Practice đã nói với Coach, dưới deck (bài) của thẻ đó, như chặng 7; phần Speaking Mock Test 3–7 MUST NOT có hàng. Không mẫu số 320 item nào MUST bị đổi.

#### Scenario: Thẻ English trong báo cáo
- **WHEN** bé nói EV1-01 với Coach trong vòng EV1 và nộp vòng
- **THEN** báo cáo có hàng EV1-01, lọc được theo deck EV1
