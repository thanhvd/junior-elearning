# player-profiles Specification

## Purpose

Cho mỗi bé có một hồ sơ riêng trên thiết bị dùng chung: tạo bằng tên và avatar, chọn lại bằng một lần chạm, đổi người chơi mà không lẫn dữ liệu. Hồ sơ chỉ tách lịch sử, không phải cơ chế xác thực.

## Requirements

### Requirement: Tạo hồ sơ bằng tên và avatar
Hệ thống SHALL cho tạo hồ sơ từ một tên và một trong bốn avatar Fox, Rabbit, Panda, Cat. Mỗi hồ sơ MUST có `profileId` ngẫu nhiên, không suy ra từ tên. Hồ sơ chỉ lưu `profileId`, `displayName`, `normalizedName`, `avatarId`, `createdAt`, `version`.

#### Scenario: Tạo hồ sơ đầu tiên
- **WHEN** chưa có hồ sơ nào, bé nhập "Mây", chọn Rabbit và bấm "Let’s go!"
- **THEN** hồ sơ mới được lưu với avatar Rabbit, trở thành hồ sơ đang chọn và màn Garden mở ra với lời chào có tên "Mây"

#### Scenario: Hai hồ sơ cùng tên có mã khác nhau
- **WHEN** tạo hai hồ sơ cùng tên "Mây"
- **THEN** hai hồ sơ có hai `profileId` khác nhau

### Requirement: Từ chối tên rỗng
Hệ thống SHALL từ chối tên rỗng hoặc chỉ có khoảng trắng và MUST hiển thị lời nhắc tiếng Anh của ứng dụng, không dùng lời nhắc mặc định của trình duyệt. Tên dài hơn 28 ký tự MUST không nhập được.

#### Scenario: Tên toàn khoảng trắng (P01)
- **WHEN** bé nhập "   " và bấm "Let’s go!"
- **THEN** không có hồ sơ nào được tạo và ô tên hiển thị lời nhắc tiếng Anh ngắn, ví dụ "Please type your name."

### Requirement: Chuẩn hóa và so trùng tên
Hệ thống SHALL chuẩn hóa tên bằng Unicode NFC, bỏ khoảng trắng đầu cuối, gộp khoảng trắng liên tiếp, so sánh không phân biệt hoa thường và giữ nguyên dấu tiếng Việt. Khi tên chuẩn hóa trùng hồ sơ có sẵn, hệ thống MUST hỏi "Is this you?" với lựa chọn mở hồ sơ cũ hoặc tạo hồ sơ mới.

#### Scenario: Biến thể của cùng tên (P02)
- **WHEN** đã có hồ sơ "Mây" và bé nhập " mây " hoặc "Mây" viết bằng Unicode tổ hợp
- **THEN** hệ thống hỏi "Is this you?", liệt kê hồ sơ "Mây" và nút "Make a new profile"

#### Scenario: Dấu khác nhau là tên khác
- **WHEN** đã có hồ sơ "Mây" và bé nhập "May"
- **THEN** hệ thống tạo hồ sơ mới, không hỏi trùng

#### Scenario: Chọn tạo riêng khi trùng tên
- **WHEN** hệ thống hỏi "Is this you?" và bé chọn "Make a new profile"
- **THEN** một hồ sơ mới được tạo, hồ sơ cũ không đổi

### Requirement: Chọn hồ sơ có sẵn
Khi đã có hồ sơ, màn chào SHALL hiển thị "Who’s playing today?" với mỗi hồ sơ là một nút có avatar và tên, cùng nút "Add a player". Chạm một hồ sơ MUST mở Garden của hồ sơ đó.

#### Scenario: Chạm hồ sơ để vào học
- **WHEN** có hồ sơ Mây và Nắng, bé chạm Nắng
- **THEN** Nắng trở thành hồ sơ đang chọn và Garden hiển thị tiến độ của Nắng

### Requirement: Đổi người chơi không lẫn dữ liệu
Tên và avatar của hồ sơ đang chọn SHALL luôn hiển thị ở đầu trang và mở được lựa chọn đổi người chơi. Trước khi đổi, hệ thống MUST lưu phần đã xác nhận của hồ sơ hiện tại và xóa mọi trạng thái hiển thị của hồ sơ đó.

#### Scenario: Hồ sơ mới không thấy bài của hồ sơ cũ (P03)
- **WHEN** Mây đang làm dở, bấm tên ở góc trên, chọn "Add a player" và tạo Nắng
- **THEN** Garden của Nắng có tiến độ 0/15 và không có câu trả lời nào của Mây

#### Scenario: Quay lại hồ sơ cũ
- **WHEN** đổi từ Nắng về Mây
- **THEN** Garden của Mây hiển thị đúng tiến độ đã lưu trước khi đổi

### Requirement: Sửa tên giữ nguyên hồ sơ
Hệ thống SHALL cho sửa tên và avatar của hồ sơ. `profileId` và mọi dữ liệu học MUST giữ nguyên. Tên mới tuân theo cùng quy tắc từ chối tên rỗng.

#### Scenario: Đổi tên
- **WHEN** đổi tên hồ sơ "Mây" thành "Mây Mây"
- **THEN** hồ sơ giữ `profileId` cũ và bản nháp đang làm vẫn mở được

### Requirement: Tên hiển thị như văn bản
Tên người chơi SHALL luôn được hiển thị như văn bản thuần, không diễn giải thành HTML, và tên dài MUST không làm tràn bố cục.

#### Scenario: Tên có ký tự đặc biệt (P19)
- **WHEN** bé tạo hồ sơ tên "<b>Tom & Jerry</b>"
- **THEN** đầu trang hiển thị nguyên chuỗi "<b>Tom & Jerry</b>" và không có phần tử HTML nào được chèn

#### Scenario: Tên dài
- **WHEN** tên dài 28 ký tự không có khoảng trắng
- **THEN** tên được rút gọn hoặc xuống dòng trong khung, trang không cuộn ngang ở khung 360 × 800

### Requirement: Lối vào cho phụ huynh
Màn chào và màn chọn người chơi SHALL có nút "For parents"; khi đã chọn hồ sơ, nút này MUST có ở đầu trang của mọi màn và trong menu người chơi. Nút MUST mở cổng phụ huynh rồi Parent Hub (đặc tả ở `parent-hub`). Mục "About" của Hub MUST giải thích bằng tiếng Anh cách dùng, nơi lưu dữ liệu và việc chọn hồ sơ không phải là mật khẩu.

#### Scenario: Mở hướng dẫn phụ huynh
- **WHEN** chưa chọn hồ sơ, bấm "For parents", trả lời đúng cổng rồi mở "About"
- **THEN** đoạn tiếng Anh về cách dùng, nơi lưu dữ liệu và "Choosing a player is not a password." hiện ra, và cổng đóng được bằng nút "Close" hoặc phím Escape mà không mở Hub

#### Scenario: Từ menu người chơi
- **WHEN** Mây đang ở Home, bấm tên ở đầu trang rồi chọn "For parents"
- **THEN** cổng phụ huynh mở ra

#### Scenario: Từ đầu trang khi đang chơi
- **WHEN** Mây đang ở bản đồ Garden Quest và bấm "For parents" ở đầu trang
- **THEN** cổng phụ huynh mở ra

### Requirement: Tải lại trang giữ người chơi của tab
Tải lại trang SHALL giữ người chơi đang chọn của tab đó mà không hỏi lại. Một tab mới hoặc lần mở app mới MUST hỏi "Who’s playing today?" như hiện nay. Tab chỉ nhớ `profileId` ngẫu nhiên trong bộ nhớ phiên của trình duyệt; giá trị này MUST NOT nằm trong localStorage, backup hay nhật ký kỹ thuật. Đổi người chơi hoặc về màn chọn người chơi MUST xóa người chơi đã nhớ của tab.

#### Scenario: Tải lại ở Home
- **WHEN** Nắng đang ở Home rồi tải lại trang
- **THEN** Home của Nắng mở lại, không hiện màn chọn người chơi

#### Scenario: Mở app lần mới
- **WHEN** hôm qua Nắng dùng app, hôm nay bố mở app trong tab mới
- **THEN** màn "Who’s playing today?" hiện ra

#### Scenario: Hồ sơ không còn trên máy
- **WHEN** tab nhớ một `profileId` không có trong danh sách hồ sơ rồi tải lại trang
- **THEN** màn chọn người chơi hiện ra
