# mock-pack-authoring Specification

## Purpose

Dữ liệu biên soạn và trình biên dịch tất định cho các bộ đề mới (Mock Test 3–7): mọi ý sinh từ template có version trên bank và fact registry có nguồn, được kiểm tra chặn build và báo cáo độ mới, coverage.

## Requirements

### Requirement: Fact registry có nguồn và người duyệt
Mỗi dữ kiện dùng để sinh ý mới SHALL nằm trong fact registry với id ổn định, entity, attribute, value, nguồn (mã E/P/S/M1/M2 + vị trí, hoặc id bank, hoặc id tranh tự dựng), trường reviewer và status draft/approved. Ý MUST NOT chứa câu hay dữ kiện viết tay không có fact hoặc bank entry; chỉ fact và tranh approved được dùng trong bộ đề đã freeze; hai fact không được cùng entity và attribute.

#### Scenario: Ý thiếu nguồn
- **WHEN** một ý R7 trỏ tới factId không có trong registry
- **THEN** compiler báo lỗi nêu mã ý và factId, và build thất bại

#### Scenario: Fact chưa duyệt khi freeze
- **WHEN** chạy compiler ở chế độ strict với một fact status draft
- **THEN** kết quả báo fact đó và không ghi bộ đề

#### Scenario: Tranh chưa duyệt
- **WHEN** bộ đề dùng một tranh status draft
- **THEN** chế độ strict báo tranh đó, và bộ đề không được tự động ghi

### Requirement: Compiler tất định
Compiler SHALL sinh Content English, Science và bộ thẻ oral của mỗi bộ chỉ từ blueprint, bank, fact registry, asset registry, seed và templateVersion, không gọi model, không random ngoài seed. Cùng input MUST cho kết quả byte-identical; tệp đã commit khác kết quả biên dịch MUST làm test thất bại.

#### Scenario: Biên dịch hai lần (C07)
- **WHEN** chạy compiler hai lần trên cùng input
- **THEN** hai kết quả giống hệt từng byte

#### Scenario: JSON bị sửa tay
- **WHEN** một ý trong `mock-test-3-english.json` bị sửa tay
- **THEN** test so khớp compiler thất bại nêu tệp đó

### Requirement: Ma trận cố định của bộ đề mới
Mỗi phần English SHALL có 9 nhóm với số ý [5,5,8,5,5,5,5,5,5] theo thứ tự L1, L2, R1–R7 (Listening 10, Reading & Writing 38, 40 phút, sound check). Mỗi phần Science SHALL có [3,2,4,7,4,4,4,2] (9/11/10, không giờ, không audio). Mỗi bộ oral SHALL có 9 thẻ O1–O9 (6 English, 3 Science). Thiếu một ô hoặc một dạng MUST làm build thất bại.

#### Scenario: Thiếu một nhóm (C02)
- **WHEN** blueprint của bộ 4 thiếu R5
- **THEN** compiler báo "m4 English: R5 missing" và không ghi bộ đề

### Requirement: Khoá đáp án duy nhất
Validator SHALL kiểm: choice có đúng một phương án là khoá; nhóm hỏi–đáp có đúng một cách ghép hoàn hảo theo ma trận tương thích 5×5; mask khớp từ; tiles chỉ ghép được một câu đúng; R3/R7 có truth value tính từ fact khớp khoá; R1 cân bằng vị trí khoá 4/4; R3, R7 mỗi nhóm 2/3 hoặc 3/2 đúng/sai; một fact chỉ đứng sau một ý trong một phần. Câu trả lời ngắn Yes/No ("No, I can’t.") hợp mọi câu hỏi cùng động từ.

#### Scenario: Hai cách ghép hỏi–đáp (C06)
- **WHEN** ma trận tương thích cho phép "Yes, I can." trả lời hai câu hỏi trong cùng nhóm
- **THEN** validator báo nhóm đó có nhiều hơn một cách ghép

#### Scenario: Một fact cho hai ý
- **WHEN** hai ô R7 trỏ cùng một fact
- **THEN** compiler báo fact đó được dùng hai lần

### Requirement: Không lộ đáp án qua tệp và nhãn
Tên tệp tranh/MP3, alt, nhãn và id vùng chạm, chữ trong SVG và live region SHALL không chứa khoá của ý nào trong cùng phần (kể cả từ cùng gốc từ 4 chữ: `twist` ↔ `twisted`). Tệp SVG tự dựng MUST NOT có phần tử text, title, desc, script hay liên kết ngoài.

#### Scenario: Tên tệp lộ màu
- **WHEN** một tranh L2 tên `pencil-blue.svg`
- **THEN** validator báo tên tệp chứa khoá "blue"

### Requirement: Fingerprint và báo cáo độ mới
Compiler SHALL tính fingerprint ngữ nghĩa của từng ý (kỹ năng, template, khái niệm/word id, fact, nhận dạng tranh, khoá; không gồm thứ tự phương án, số câu, id). Trùng fingerprint trong một phần MUST làm build thất bại. Báo cáo SHALL nêu tỉ lệ ý English R1–R7 khác M1/M2 (mục tiêu ≥80 %), số fact/tranh duy nhất và ý Science dùng lại kèm lý do.

#### Scenario: Báo cáo độ mới (C08)
- **WHEN** biên dịch bộ 3
- **THEN** báo cáo novelty ghi tỉ lệ R1–R7 khác M1/M2 và liệt kê từng ý dùng lại cùng reuseReason

### Requirement: Coverage theo nguồn
Compiler SHALL ghi báo cáo coverage theo nguồn, topic, skill và bộ đề, đếm trực tiếp ý chấm (không tính ví dụ, phương án nhiễu), và nêu nhóm P nào chưa được bao phủ cùng bài Learn liên kết.

#### Scenario: Coverage (C09)
- **WHEN** biên dịch xong các bộ hiện có
- **THEN** báo cáo coverage liệt kê từng ý với nguồn hoặc fact đã duyệt và không ý nào thiếu
