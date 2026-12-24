## ADDED Requirements

### Requirement: Dòng Word Garden trong My results
Dòng của lượt Word Garden SHALL ghi "Word Garden · {tên bài} · {tên trò hoặc Check}", ngày giờ và số thẻ theo trạng thái thay cho điểm, như dòng lượt luyện tập. Lượt Word Garden MUST hiện ở bộ lọc "All" và "Science", MUST NOT hiện ở "Tests", "Speaking", "English" hay "Quest". Mở dòng MUST hiện kết quả lượt theo bản chụp lúc nộp.

#### Scenario: Lượt Check trong My results
- **WHEN** Mây nộp lượt Check bài Materials với 7 First try và 1 Corrected, rồi mở "My results" và chọn "Science"
- **THEN** có dòng "Word Garden · Materials · Check" kèm "7 first try · 1 corrected", không có điểm "x/tổng"
