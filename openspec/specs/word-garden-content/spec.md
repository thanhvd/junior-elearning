# word-garden-content Specification

## Purpose

Dữ liệu và bộ sinh của Word Garden: registry 47 từ Science Remember có nguồn và người duyệt, tranh tự vẽ, cặp trái nghĩa, tám bài, sáu trò và vòng Check sinh tất định từ dữ liệu, kiểm tra chặn build khi thiếu.

## Requirements

### Requirement: Registry từ Science có nguồn
Ứng dụng SHALL có một registry từ Science gồm đúng một dòng cho mỗi mục của `science.remember` (47 dòng), khớp theo mã mục. Mỗi dòng MUST có: tranh (đường dẫn một tệp SVG riêng của từ đó), nghĩa tiếng Việt chép nguyên văn booklet (phần sau dấu "—" của dòng Remember), nguồn booklet dạng `S/U3D/p13`, người duyệt và trạng thái `approved` hoặc `draft`. Từ, nghĩa tiếng Anh và nguồn của từ MUST đọc từ `science.remember`, không chép lại trong registry.

#### Scenario: Dòng rigid
- **WHEN** đọc dòng registry của `U3D-rigid`
- **THEN** dòng có nghĩa tiếng Việt "khó uốn", tranh riêng của rigid, nguồn `S/U3D/p13` và người duyệt; từ "rigid" và nghĩa "Does not bend easily." lấy từ `science.remember`

#### Scenario: Thiếu một từ
- **WHEN** registry không có dòng cho `U3G-recycle`
- **THEN** kiểm tra nội dung báo lỗi và build dừng

### Requirement: Ngân hàng Science không đổi
Ngân hàng `science.remember` MUST NOT nhận nghĩa tiếng Việt hay trường mới; nghĩa tiếng Việt chỉ nằm trong registry từ.

#### Scenario: Ngân hàng giữ nguyên
- **WHEN** so `science.remember` trước và sau thay đổi
- **THEN** không mục nào có thêm nghĩa tiếng Việt

### Requirement: Sự thật của tranh
Mỗi dòng registry SHALL liệt kê các từ khác mà tranh đó cũng cho thấy (ví dụ tranh hòn đá của "hard" cũng cho thấy rough, dull, rigid, strong, stone). Một phương án nhiễu MUST NOT là từ mà tranh của câu hỏi cũng cho thấy, và một tranh nhiễu MUST NOT cho thấy từ đáp án. Tranh MUST NOT chứa chữ của từ đó hay bất kỳ chữ đáp án nào; mô tả ảnh cho đọc màn hình MUST NOT nêu đáp án trong câu hỏi.

#### Scenario: Không có phương án nhập nhằng
- **WHEN** sinh thẻ "nhìn tranh chọn từ" cho tranh của `U3C-hard`
- **THEN** không phương án nhiễu nào là rough, dull, rigid, strong hay stone

### Requirement: Cặp trái nghĩa có nguồn
Registry SHALL có danh sách cặp trái nghĩa, mỗi cặp gồm hai mã mục của `science.remember` và nguồn booklet nơi hai từ đứng thành cặp. Bản đầu có đúng 8 cặp: living/non-living, loud/quiet, near/far away, hard/soft, rough/smooth, shiny/dull, flexible/rigid, strong/weak. Mỗi từ MUST nằm trong nhiều nhất một cặp, và hai từ của cặp MUST cùng một bài.

#### Scenario: Cặp không có nguồn
- **WHEN** một cặp trong registry thiếu nguồn
- **THEN** kiểm tra nội dung báo lỗi và build dừng

### Requirement: Tám bài theo mục booklet
Từ SHALL được chia thành 8 bài theo mã mục, theo thứ tự booklet: Living things (U1A), Plant parts (U1C, U1D), Sound (U2A), Materials (U3A), Properties (U3C), More properties (U3D), Changing shapes (U3F), Recycling (U3G). Mỗi từ MUST thuộc đúng một bài; tổng là 47 từ; thứ tự từ trong bài theo `science.remember`.

#### Scenario: Bài Plant parts
- **WHEN** mở bài Plant parts
- **THEN** bài có đúng sáu từ roots, stem, leaf, flower, light, water theo thứ tự đó

### Requirement: Sáu trò sinh từ dữ liệu
Thẻ chơi SHALL được sinh tất định từ `science.remember` + registry thành sáu trò (a)–(f), không có câu tự viết ngoài các câu hướng dẫn cố định. Nghĩa tiếng Việt MUST NOT có trong câu hỏi, phương án, gợi ý hay lời giải thích.

#### Scenario: Bài Recycling chỉ có ba từ
- **WHEN** sinh thẻ (a) cho `U3G-reuse`
- **THEN** ba phương án là litter, reuse, recycle theo thứ tự tất định

### Requirement: Trò chọn từ, nghe chạm tranh, nghĩa chọn từ
- (a) nhìn tranh chọn từ: tranh của từ, ba phương án chữ;
- (b) nghe chạm tranh: nút nghe đọc từ bằng giọng máy, ba phương án tranh, chữ của từ SHALL NOT hiện trước khi thẻ xong;
- (c) nghĩa chọn từ: nghĩa tiếng Anh nguyên văn, ba phương án chữ; không có thẻ khi nghĩa chứa chính từ đó, và không phương án nào là từ có trong nghĩa.

#### Scenario: Nghĩa lộ đáp án
- **WHEN** sinh thẻ (c) cho `U3A-metal` (nghĩa "A metal spoon.")
- **THEN** không có thẻ (c) cho metal; và thẻ (c) của roots ("Take in water from the soil.") không có phương án water

### Requirement: Trò điền chữ, không cùng nhóm, trái nghĩa
- (d) điền chữ thiếu: tranh và từ với các nguyên âm (trừ chữ đầu) bị ẩn, bé gõ chữ thiếu; SHALL chỉ có cho từ một chữ không có "/" và có ít nhất một chữ bị ẩn;
- (e) không cùng nhóm: bốn tranh, ba cùng nhóm "material" hoặc "plant part" và một của nhóm kia; câu hỏi "Which one is not a material?" hoặc "Which one is not a part of a plant?"; chỉ ở bài Materials và Plant parts;
- (f) trái nghĩa: tranh và từ của một vế, ba phương án chữ gồm vế kia và hai từ không thuộc cặp đó trong cùng bài.

#### Scenario: Thẻ điền chữ của metal
- **WHEN** sinh thẻ (d) cho `U3A-metal`
- **THEN** mẫu là "m_t_l", đáp án là "metal"

#### Scenario: Từ ghép không có thẻ điền chữ
- **WHEN** sinh thẻ (d) cho bài Sound
- **THEN** "sound source" và "far away" không có thẻ (d)

### Requirement: Phương án nhiễu và đáp án
Phương án nhiễu MUST lấy từ cùng bài (trò e lấy một tranh từ bài kia). Một trò SHALL NOT có thẻ cho một từ khi không đủ hai phương án nhiễu hợp lệ. Mỗi thẻ MUST có đúng một đáp án; thứ tự phương án MUST tất định theo mã thẻ.

#### Scenario: Không đủ ba phương án
- **WHEN** sinh thẻ (b) cho `U1A-living` mà tranh animal, plant, grow đều cho thấy vật sống
- **THEN** không có thẻ (b) cho living; vòng Play và Check dùng các trò khác của từ đó

### Requirement: Vòng Play và Check tất định
Mỗi bài SHALL có một vòng Play cho mỗi trò có thẻ trong bài đó (mỗi từ hợp lệ một thẻ) và một vòng Check gồm đúng một thẻ cho mỗi từ của bài; trò của mỗi thẻ Check xoay vòng tất định theo thứ tự từ qua các trò từ đó có. Mã vòng ổn định dạng `words-science-{bài}-{trò}` và `words-science-{bài}-check`; mã thẻ chứa mã mục. Cùng `contentVersion` MUST cho ra cùng vòng, cùng thẻ, cùng thứ tự.

#### Scenario: Check của Living things
- **WHEN** sinh vòng Check của bài Living things
- **THEN** vòng có năm thẻ, mỗi thẻ một từ, và hai lần sinh cho cùng kết quả

### Requirement: Kiểm tra Word Garden chặn build
Kiểm tra nội dung SHALL dừng build khi: thiếu hoặc thừa dòng registry, thiếu nghĩa tiếng Việt, nguồn hay người duyệt, có dòng `draft`, tranh thiếu tệp, cặp sai quy tắc, một từ không có thẻ nào trong vòng Check, một thẻ có ít hơn ba phương án, có hai phương án trùng, hoặc một thẻ có nhiều hơn một đáp án theo quy tắc sự thật của tranh. Tệp tranh trong thư mục Word Garden mà không dòng nào dùng MUST làm build dừng.

#### Scenario: Tranh draft
- **WHEN** dòng của `U2A-loud` có trạng thái `draft`
- **THEN** build dừng và báo mã mục `U2A-loud`
