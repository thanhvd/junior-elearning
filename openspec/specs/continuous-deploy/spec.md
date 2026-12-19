# continuous-deploy Specification

## Purpose

Mỗi commit mới trên nhánh `main` ở GitHub tự được build, kiểm tra và đưa lên site gia đình, với kết quả báo về GitHub, mà không cần vào server làm tay và không mở thêm quyền truy cập server.

## Requirements

### Requirement: Push vào main tự deploy
Mỗi lần nhánh `main` trên GitHub nhận commit mới, hệ thống SHALL tự build và deploy commit mới nhất của `main` lên `https://junior-elearning.thanhvu.work` mà không cần thao tác trên server.

#### Scenario: Push một commit
- **WHEN** một commit được push vào `main` và build thành công
- **THEN** trong vòng 10 phút, site phục vụ bản build của commit đó (tài nguyên `/assets/*.js` trên trang chủ khớp bản build mới)

#### Scenario: Push nhánh khác
- **WHEN** một commit được push vào nhánh không phải `main`
- **THEN** không có lần deploy nào chạy và site giữ nguyên

### Requirement: Deploy bằng tay từ GitHub
Phụ huynh SHALL chạy lại được một lần deploy của `main` từ tab Actions trên GitHub mà không cần push commit mới.

#### Scenario: Bấm chạy tay
- **WHEN** phụ huynh bấm "Run workflow" cho workflow deploy trên `main`
- **THEN** commit mới nhất của `main` được deploy và lần chạy hiện xanh nếu thành công

### Requirement: Kết quả hiện trên GitHub
Mỗi lần deploy MUST kết thúc với trạng thái thành công hoặc thất bại trên GitHub, và log build/kiểm tra MUST xem được trong lần chạy đó.

#### Scenario: Test lỗi
- **WHEN** commit mới trên `main` làm một test Vitest lỗi
- **THEN** lần chạy deploy hiện đỏ trên GitHub, log có tên test lỗi, và site vẫn phục vụ bản trước đó

#### Scenario: Kiểm tra sau deploy lỗi
- **WHEN** build thành công và đã publish nhưng một kiểm tra `--check` trên HTTPS thất bại
- **THEN** lần chạy hiện đỏ trên GitHub và log ghi rõ kiểm tra nào FAIL

### Requirement: Mỗi lúc một lần deploy
Tại một thời điểm MUST có tối đa một lần deploy chạy trên server. Các lần kích hoạt đến sau MUST chờ, không bị huỷ, và sau khi tất cả xong site MUST phục vụ commit mới nhất của `main`.

#### Scenario: Hai push liên tiếp
- **WHEN** hai commit được push vào `main` cách nhau vài giây
- **THEN** hai lần deploy chạy lần lượt, không chồng nhau, và cuối cùng site phục vụ commit thứ hai

### Requirement: Chỉ đi tiến theo main
Checkout deploy MUST chỉ cập nhật bằng fast-forward tới `origin/main`. Nếu không fast-forward được (lịch sử bị viết lại, hoặc checkout có thay đổi cục bộ), lần deploy MUST thất bại mà không sửa checkout và không đổi site.

#### Scenario: Lịch sử main bị force-push
- **WHEN** `main` trên GitHub bị force-push tới lịch sử không chứa commit đang deploy
- **THEN** lần chạy hiện đỏ với thông báo không fast-forward được, checkout và site giữ nguyên

#### Scenario: Checkout deploy có file sửa dở
- **WHEN** checkout deploy có thay đổi chưa commit
- **THEN** lần chạy hiện đỏ và các thay đổi đó không bị ghi đè

### Requirement: Deploy key chỉ chạy được lệnh deploy
Khoá SSH mà GitHub dùng MUST chỉ kích hoạt được lần deploy. Nó MUST NOT mở được shell, chạy được lệnh khác, chuyển tiếp cổng, hay đăng nhập bằng TTY. Server MUST được xác minh bằng host key đã ghim.

#### Scenario: Thử chạy lệnh khác bằng deploy key
- **WHEN** ai đó dùng deploy key để SSH và gửi lệnh `cat ~/.ssh/id_ed25519`
- **THEN** lệnh đó không chạy; chỉ quy trình deploy chạy (hoặc kết nối bị từ chối)

#### Scenario: Host key không khớp
- **WHEN** máy chủ trả lời bằng host key khác host key đã ghim
- **THEN** workflow dừng trước khi gửi gì và hiện đỏ

### Requirement: Chỉ checkout deploy được publish
Việc build và publish MUST chỉ chạy được từ checkout đang phục vụ container của site. Chạy publish từ checkout khác MUST thất bại mà không đổi site; chạy kiểm tra (`--check`) MUST vẫn được ở mọi checkout.

#### Scenario: Deploy từ thư mục làm việc
- **WHEN** chạy `scripts/deploy.sh` trong `~/projects/junior-elearning` trong khi site được phục vụ từ `~/deploy/junior-elearning`
- **THEN** script dừng với mã lỗi, nói rõ checkout nào được phép deploy, và site giữ nguyên

#### Scenario: Kiểm tra từ thư mục làm việc
- **WHEN** chạy `scripts/deploy.sh --check https://junior-elearning.thanhvu.work` trong `~/projects/junior-elearning`
- **THEN** các kiểm tra chạy bình thường
