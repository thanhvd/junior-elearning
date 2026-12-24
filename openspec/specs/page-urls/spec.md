# page-urls Specification

## Purpose

Cho mỗi màn của app một địa chỉ riêng trên URL để tải lại trang không mất chỗ đang ở, Back/Forward của trình duyệt đi theo các màn đã qua, và phụ huynh gửi được link mở thẳng một trang nội dung.

## Requirements

### Requirement: Mỗi màn có địa chỉ hash
Mỗi màn chính SHALL có địa chỉ dạng `/#/…` và URL MUST đổi theo mỗi lần chuyển màn: Home, Learn theo tab, Progress, Discovery Garden, Word Garden, Practice Tests, bảng một bộ đề, kết quả bộ đề, một vòng/bài theo `testId`, một kết quả, Garden Quest, My review list, My garden, Report, My results, Speaking Coach, từng mục Parent Hub. Đường dẫn ngoài `/` MUST NOT được dùng; hộp thoại và menu MUST NOT có địa chỉ.

#### Scenario: Mở Word Garden
- **WHEN** Mây ở Learn và bấm banner Word Garden
- **THEN** URL là `/#/words`

#### Scenario: Mở một vòng luyện tập
- **WHEN** Mây mở một vòng của Practice Garden có `testId` là `practice-science-1`
- **THEN** URL là `/#/play/practice-science-1`

#### Scenario: Hộp thoại không đổi URL
- **WHEN** Mây đang ở `/#/tests` và chạm Mock Test 1 làm hộp "Get ready" mở ra
- **THEN** URL vẫn là `/#/tests`

### Requirement: URL không chứa dữ liệu cá nhân
Địa chỉ SHALL chỉ chứa id nội dung (`testId`, id bộ đề, tên tab, tên mục) hoặc id bản ghi ngẫu nhiên. URL MUST NOT chứa tên người chơi, `profileId`, câu trả lời hay đáp án.

#### Scenario: Địa chỉ một kết quả
- **WHEN** Mây mở kết quả một vòng đã nộp
- **THEN** URL là `/#/results/{attemptId}` và không có tên hay `profileId` của Mây

### Requirement: Tải lại trang giữ chỗ
Tải lại trang SHALL mở lại đúng màn của địa chỉ, với cùng người chơi của tab đó. Một bài đang làm MUST mở lại đúng chặng, câu hoặc thẻ đã lưu trong bản nháp; đồng hồ bài thi MUST tiếp tục theo hạn giờ đã lưu.

#### Scenario: Tải lại giữa bài
- **WHEN** Mây đang ở câu 3 task 2 của Mock Test 2 rồi tải lại trang
- **THEN** Mock Test 2 mở lại ở câu 3 task 2 với các câu đã làm, đồng hồ không bắt đầu lại

#### Scenario: Tải lại ở bảng bộ đề
- **WHEN** Mây ở `/#/tests/m3` rồi tải lại trang
- **THEN** Practice Tests mở với bảng Mock Test 3 đang mở

#### Scenario: Tải lại ở tab Learn
- **WHEN** Mây ở tab Science của Learn rồi tải lại trang
- **THEN** Learn mở ở tab Science

### Requirement: Mở địa chỉ giống như chạm
Mở một địa chỉ SHALL làm đúng việc mà lần chạm tương ứng làm: đề gốc chưa có bài dở MUST mở hộp "Get ready" trên màn Practice Tests; vòng luyện tập chưa có bài dở MUST bắt đầu một vòng như khi chạm; bài có bản nháp MUST mở bản nháp đó.

#### Scenario: Link đề gốc chưa làm
- **WHEN** hồ sơ chưa có bài dở Mock Test 1 mở `/#/play/mock-test-1`
- **THEN** màn Practice Tests hiện hộp "Get ready" của Mock Test 1 và chưa có bản nháp nào được lưu

### Requirement: Link chia sẻ khi chưa chọn người chơi
Mở một địa chỉ khi tab chưa có người chơi SHALL hiện màn chọn người chơi (hoặc màn chào khi máy chưa có hồ sơ); sau khi chọn hoặc tạo người chơi, app MUST mở đúng địa chỉ đó.

#### Scenario: Gửi link cho người nhà
- **WHEN** bà mở `/#/words` trên máy có hồ sơ "Bin" và chọn Bin
- **THEN** Word Garden của Bin mở ra

#### Scenario: Máy chưa có hồ sơ
- **WHEN** một máy chưa có hồ sơ mở `/#/tests/m4` rồi tạo hồ sơ "Na"
- **THEN** Practice Tests của Na mở với bảng Mock Test 4

### Requirement: Địa chỉ không mở được thì về màn khu vực
Địa chỉ trỏ tới thứ không có trên máy này hoặc trong bản build này (`testId` lạ, bộ đề chưa phát hành, kết quả không có trên máy, chặng quest khi chưa có hành trình, địa chỉ lạ) SHALL mở màn khu vực gần nhất (Learn, Word Garden, Practice Tests, bản đồ Garden Quest hoặc Home) và thay URL bằng địa chỉ màn đó. App MUST NOT hiện màn lỗi và MUST NOT tạo bản nháp hay bản ghi cho địa chỉ đó. Bài có bản nháp phiên bản cũ MUST hiện hộp "This test was updated. Your answers are kept." như hiện nay.

#### Scenario: Kết quả của máy khác
- **WHEN** máy B mở `/#/results/abc` mà máy B không có bản ghi `abc`
- **THEN** My results mở ra và URL là `/#/history`

#### Scenario: Chặng quest khi chưa có hành trình
- **WHEN** hồ sơ chưa có hành trình mở `/#/play/quest-s3`
- **THEN** bản đồ Garden Quest mở với nút "Start quest" và chưa có khóa `draft:garden-quest`

#### Scenario: Địa chỉ lạ
- **WHEN** Mây mở `/#/abc`
- **THEN** Home mở ra và URL là `/#/home`

### Requirement: Back và Forward của trình duyệt
Back và Forward của trình duyệt (cả vuốt lùi trên iPad) SHALL mở lại màn của địa chỉ trước/sau và MUST đóng mọi hộp thoại đang mở. Lùi ra khỏi một bài MUST giống nút "Home" của bài: phần đã xác nhận đã được lưu, âm thanh dừng, bài vẫn dở.

#### Scenario: Lùi về Learn
- **WHEN** Mây đi Home → Learn → Word Garden rồi bấm Back
- **THEN** Learn mở ra

#### Scenario: Lùi giữa bài
- **WHEN** Mây đang nghe track ở câu 2 của Mock Test 1 rồi bấm Back
- **THEN** âm thanh dừng, màn trước mở ra và thẻ Mock Test 1 ghi số câu đã làm với "Continue"

### Requirement: Địa chỉ Coach không bật micro
Mở `/#/coach` SHALL mở trang chủ Speaking Coach khi Coach được phép cho người chơi đó và MUST NOT xin quyền micro; micro chỉ được xin khi bé bấm "Tap to speak" (hoặc người lớn bấm "Check microphone"). Khi Coach không được phép (flag tắt hoặc chưa đồng ý), địa chỉ MUST mở Learn.

#### Scenario: Tải lại ở Coach
- **WHEN** Mây ở `/#/coach` rồi tải lại trang
- **THEN** trang chủ Speaking Coach mở ra và trình duyệt không hỏi quyền micro

#### Scenario: Coach chưa bật
- **WHEN** hồ sơ chưa được người lớn bật Coach mở `/#/coach`
- **THEN** Learn mở ra
