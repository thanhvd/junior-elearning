# word-garden Specification

## Purpose

Khu Word Garden trong Learn: banner có tiến độ, danh sách bài, thẻ Learn có tranh, nghĩa và nghĩa tiếng Việt của booklet, vòng Play và Check dùng thẻ luyện tập, lưu riêng khỏi tiến độ luyện tập, Today và phần thưởng.

## Requirements

### Requirement: Banner Word Garden trong Learn
Màn Learn (Practice Garden) SHALL có banner "Word Garden" ngay dưới banner Discovery Garden, cùng kiểu, với dòng phụ "Science words · x/47" trong đó x là số từ đã thuộc của hồ sơ đang chọn. Chạm banner MUST mở khu Word Garden. Nút "Home" trong Word Garden MUST về màn Learn.

#### Scenario: Banner của hồ sơ mới
- **WHEN** một hồ sơ chưa có lượt Word Garden nào mở Learn
- **THEN** banner ghi "Word Garden" và "Science words · 0/47" ngay dưới Discovery Garden

### Requirement: Danh sách bài
Khu Word Garden SHALL hiện 8 bài theo thứ tự booklet, mỗi bài có tranh một từ của bài, tên bài, "x of n words" (đã thuộc trên tổng), và ba nút "Learn", "Play", "Check". "Play" MUST mở danh sách trò của bài (chỉ trò có thẻ), mỗi trò có tên và câu hướng dẫn ngắn.

#### Scenario: Trò của bài Sound
- **WHEN** bé chạm "Play" ở bài Sound
- **THEN** danh sách có "Picture words", "Listen and find", "What does it mean?", "Missing letters", "Opposites" và không có "Odd one out"

### Requirement: Thẻ Learn
Thẻ Learn SHALL hiện một từ mỗi màn: tranh to, từ, nghĩa tiếng Anh nguyên văn, nghĩa tiếng Việt nguyên văn booklet, nút "Listen" đọc từ tiếng Anh bằng giọng máy, nút "Back" và "Next", và "Word n of N". Nghĩa tiếng Việt MUST được đánh dấu là tiếng Việt cho đọc màn hình và MUST NOT được đọc to. Thẻ cuối MUST có nút "Play now" mở danh sách trò. Thẻ Learn MUST NOT lưu bản ghi nào và MUST NOT đổi tiến độ.

#### Scenario: Học từ rigid
- **WHEN** bé mở Learn của bài More properties và đi tới rigid
- **THEN** thẻ hiện tranh rigid, "rigid", "Does not bend easily.", "khó uốn"; chạm "Listen" đọc "rigid"

#### Scenario: Không có giọng máy
- **WHEN** thiết bị không có giọng đọc tiếng Anh
- **THEN** nút "Listen" vẫn có nhưng không phát gì và thẻ vẫn dùng được; không có thông báo lỗi chặn

### Requirement: Vòng Play và Check dùng thẻ luyện tập
Vòng Play và Check SHALL chạy như một lượt luyện tập: một thẻ mỗi màn, "Check" sau khi chọn, gợi ý sau lần sai đầu, lời giải thích khi thẻ xong, "Skip", lưu bản nháp sau mỗi thao tác, tiếp tục được sau khi tải lại. Kết thúc MUST mở màn kết quả lượt luyện tập với số thẻ theo trạng thái, "Play again" mở lại vòng đó với mã lượt mới, và "Home" về khu Word Garden.

#### Scenario: Sai rồi đúng
- **WHEN** ở thẻ (c) "Can bend." bé chọn rigid, bấm "Check", rồi chọn flexible và bấm "Check"
- **THEN** sau lần đầu màn hiện gợi ý; sau lần hai thẻ xong, ghi Corrected và hiện lời giải thích

#### Scenario: Tải lại giữa vòng
- **WHEN** bé làm xong 3 thẻ của Check bài Materials rồi tải lại trang và mở lại Check
- **THEN** vòng mở ở thẻ 4 với 3 thẻ đã xong

### Requirement: Đã thuộc từ
Một từ SHALL được tính là đã thuộc khi lượt Check gần nhất có thẻ của từ đó ghi First try. Tiến độ MUST được tính lại từ bản ghi đã nộp mỗi lần, MUST NOT lưu thành khóa riêng, và lượt Play MUST NOT đổi tiến độ.

#### Scenario: Quên sau khi đã thuộc
- **WHEN** bé đúng ngay "metal" ở một lượt Check, rồi sai lần đầu "metal" ở lượt Check sau
- **THEN** "metal" không còn được tính đã thuộc và banner giảm một

### Requirement: Lưu riêng khỏi luyện tập và phần thưởng
Mỗi lượt Play hoặc Check đã nộp SHALL là một bản ghi attempt bất biến với khóa sẵn có và chế độ riêng của Word Garden. Lượt Word Garden MUST NOT được tính vào Practice progress, bằng chứng ý, My review list, Today's plan, báo cáo Garden Quest, hạt, hoa hay sticker. Lượt Word Garden MUST đi theo backup và restore như mọi attempt. Không có khóa lưu trữ mới.

#### Scenario: Practice progress không đổi
- **WHEN** bé nộp một lượt Check của bài Sound với năm First try
- **THEN** Practice progress, Today's plan và số hạt giữ nguyên; banner Word Garden tăng năm

#### Scenario: Restore bản sao
- **WHEN** phụ huynh restore một file backup có lượt Word Garden vào thiết bị khác
- **THEN** lượt đó hiện trong My results của hồ sơ được restore và tiến độ Word Garden tính lại từ nó

### Requirement: Nghĩa tiếng Việt chỉ trên thẻ Learn
Nghĩa tiếng Việt SHALL chỉ xuất hiện trên thẻ Learn. Mọi chữ khác của Word Garden (tên khu, tên bài, tên trò, hướng dẫn, nút, gợi ý, lời giải thích, nhãn đọc màn hình) MUST là tiếng Anh (en-GB), mỗi câu hướng dẫn nêu một thao tác.

#### Scenario: Thẻ chơi không có tiếng Việt
- **WHEN** bé mở bất kỳ thẻ Play hay Check nào
- **THEN** không chữ tiếng Việt nào hiện trên màn, kể cả sau khi thẻ xong

### Requirement: Chạm và bàn phím
Mọi nút và phương án tranh của Word Garden SHALL có vùng chạm ít nhất 48 px, dùng được bằng bàn phím, và không cần kéo thả. Hiệu ứng chuyển động MUST tắt khi giảm chuyển động bật (hệ điều hành hoặc Settings).

#### Scenario: Chọn tranh bằng bàn phím
- **WHEN** bé dùng Tab tới phương án tranh thứ hai của thẻ (b) và nhấn Enter
- **THEN** tranh đó được chọn và đánh dấu bằng ký hiệu cùng trạng thái nhấn
