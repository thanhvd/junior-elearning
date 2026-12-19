# Design

## Context

- `src/storage.ts`: khóa `hk1:v1:*`, mỗi giá trị là phong bì `{ v: 1, rev, data }`; `write` so revision (tab khác → `stale`), lỗi ghi → giữ trong `memory` và `ephemeral`; `keys(prefix)` liệt kê cả khóa đang giữ trong trang. Không có hàm xoá; `Backend` không có `removeItem`.
- Mọi dữ liệu học nằm dưới `{profileId}:draft:*` (gồm bản sao quest cũ `draft:garden-quest-{questId}`, `draft:quest-s{k}-{questId}`), `{profileId}:attempt:{attemptId}`, `{profileId}:review:{reviewId}`; danh sách hồ sơ ở `profiles`. Mọi tra cứu đều theo `profileId` (`listAttempts`, `isSubmitted`, `reviews()`, `enter`). Phần thưởng và tiến độ tính lại (`gardenOf`, `progressOf`).
- `enter(p)` gọi `expireDue()` nên bản nháp tính giờ quá hạn được chốt một lần ở mốc `deadlineAt` (`submit(..., 'time-up')`).
- Parent Hub và mục con có từ `p5-today-parent-hub`.

## Goals / Non-Goals

**Goals:**
- Phần kiểm tra và lập kế hoạch khôi phục là hàm thuần, kiểm bằng Vitest; chỉ `applyRestore` chạm `store`.
- Không ghi đè, không xoá dữ liệu thật trong mọi nhánh lỗi.

**Non-Goals:**
- Bộ chuyển đổi schema: chỉ có `schemaVersion: 1`; thêm bộ chuyển đổi khi có schema 2 (B06 = Not applicable, ghi lý do trong nghiệm thu).
- Cấp lại `attemptId`/`reviewId` cho bản sao (xem D4).
- Dán JSON, nhắc lịch sao lưu, ghi "lần sao lưu gần nhất".

## Decisions

### D1. Định dạng tệp

```json
{
  "format": "little-explorer-backup", "schemaVersion": 1, "appVersion": "0.1.0",
  "exportedAt": "2026-12-19T04:00:00.000Z", "scope": "player",
  "profiles": [{ "profile": { "profileId": "…", "displayName": "Mây", "...": "…" },
                 "records": { "draft:mock-test-1": { }, "attempt:abc": { }, "review:xyz": { } } }],
  "checksum": "<sha-256 hex>"
}
```

- `records` lưu `data` của phong bì (không `rev`), khóa là phần sau `{profileId}:`. Lý do: giữ nguyên hình dạng bản ghi app đã dùng, khôi phục là ghi lại đúng khóa; không cần ánh xạ kiểu dữ liệu thứ hai.
- `appVersion` lấy từ `package.json` qua `define` của Vite (`__APP_VERSION__`); `p5-device-offline` dùng lại hằng này.

### D2. Chuẩn hoá và checksum

`canonical(value)`: `JSON.stringify` với khóa object sắp theo thứ tự, mảng giữ thứ tự. `checksum = hex(SHA-256(canonical(file không có checksum)))` qua `crypto.subtle.digest`. Ghi rõ trên màn: kiểm tra phát hiện tệp hỏng hoặc bị sửa, không phải chữ ký bảo mật. Lý do: PHASE-5 §7.2; Web Crypto có sẵn ở trình duyệt (HTTPS, localhost) và Node của Vitest, không cần thư viện.

### D3. `checkBackup(text, existing: Profile[]) → { ok: Plan } | { error: string }`

Theo thứ tự, dừng ở lỗi đầu: kích thước (kiểm `file.size` trước khi đọc), `JSON.parse`, `format`, `schemaVersion` (> 1 → "newer version", khác → "not a backup"), `scope` và số hồ sơ (`player` → đúng 1), checksum, rồi từng hồ sơ: `profileId` khớp `^[A-Za-z0-9_-]{6,64}$` và không trùng trong tệp, `displayName` qua `cleanName` không rỗng và ≤ `NAME_MAX`, `avatarId` thuộc `AVATARS`; từng khóa bản ghi khớp `^(draft|attempt|review):[A-Za-z0-9_-]{1,80}$`; `data.profileId === profileId`; attempt có `attemptId` = phần đuôi khóa, `testId`/`contentVersion` là chuỗi, `submittedAt` số hữu hạn, `score` có số; review có `reviewId` = đuôi khóa, `itemId` chuỗi, `at` số; draft có `attemptId`, `testId` chuỗi, `status`. `parentAttemptId`/`sourceAttemptId` nếu trỏ tới `attemptId` của hồ sơ khác trong tệp → lỗi; trỏ tới mã không có trong tệp thì giữ nguyên (dữ liệu gốc có thể đã như vậy). Tổng hồ sơ sau nhập ≤ 20.
- Lỗi chỉ là vài câu cố định; không ghép chuỗi từ tệp vào thông báo. Tên trong bản xem trước hiển thị qua React (văn bản thuần, như spec `player-profiles`).
- `Plan = { scope, exportedAt, appVersion, players: { profile, records, copyOf?: string }[] }` — `copyOf` khi mã đã có trên máy; khi đó `profile` mang `newId()`, `displayName` = tên rút gọn + " (copy)" ≤ `NAME_MAX`, và `profileId` trong mọi bản ghi được thay.

### D4. Bản sao chỉ đổi `profileId`

Chỉ `profileId` (khóa và trường trong bản ghi) đổi; `attemptId`, `reviewId`, `questId`, `rewardId` giữ nguyên. Lý do: mọi khóa và tra cứu đã nằm trong không gian của `profileId`, nên mã cũ không thể đụng hồ sơ gốc; giữ mã thì mọi liên kết (`parentAttemptId`, `sourceAttemptId`, review → attempt, bản nháp quest → `questId`) vẫn đúng mà không cần bảng ánh xạ. Thay thế: cấp mã mới cho mọi bản ghi như prototype — thêm bảng ánh xạ và rủi ro sót một liên kết, không lợi gì vì khóa đã tách.

### D5. `applyRestore(store, plan) → 'ok' | 'failed'`

1. `store.status().ephemeral` → từ chối trước (nút đã bị chặn).
2. Với từng hồ sơ, từng bản ghi: `store.write(`${pid}:${key}`, data)`; ghi lại danh sách khóa đã ghi. Mọi khóa là khóa mới (mã hồ sơ mới hoặc chưa có trên máy) nên không đè gì.
3. Bất kỳ kết quả khác `'ok'` → `store.discard(written)` → `'failed'`.
4. Cuối cùng `store.write('profiles', [...hiện có, ...mới])`; khác `'ok'` → `discard` → `'failed'`.
- `discard(keys)` mới trong `storage.ts`: `backend.removeItem` + bỏ khỏi `memory`/`persisted`, chỉ gọi với danh sách vừa ghi trong bước 2. Đây là chỗ duy nhất app xoá khóa; quy tắc "không xoá lịch sử" giữ nguyên vì đó là khóa của giao dịch dở. Lý do: PHASE-5 §7.3 bước 4–5 ("đổi chỉ mục sau cùng", "dọn duy nhất phần tạm của giao dịch").
- Đóng trang giữa bước 2 và 4: khóa mồ côi của mã hồ sơ chưa có trong danh sách, không ai đọc tới. Ghi chú `ponytail:` — không có dọn rác lúc khởi động; thêm nếu đo thấy chiếm chỗ.
- Sau `'ok'`: `setProfiles` từ `store.read('profiles')`, Hub hiện "Restored. Choose the player to keep going." (không tự vào hồ sơ).

### D6. Xuất

`exportBackup(store, scope, profileIds, now)`: đọc `profiles`, với mỗi hồ sơ `store.keys(`${pid}:`)` lọc tiền tố `draft:`/`attempt:`/`review:`, `store.read` từng khóa (đọc cả phần đang giữ trong trang khi `ephemeral`), dựng tệp, checksum. Tải bằng `Blob` + `<a download>` + `URL.revokeObjectURL`. Không có bước gửi mạng.

### D7. Màn Backup (`src/screens/Backup.tsx`)

Các nút theo spec; `<input type="file" accept="application/json,.json">` ẩn sau nút "Restore from a file" (≥ 48 px). Bản xem trước là danh sách hồ sơ + "Restore backup" / "Cancel". Mỗi lần chọn tệp tăng một số đếm; kết quả đọc của lần cũ bị bỏ (rời mục hoặc đổi người chơi làm Hub unmount nên tự huỷ). Thông báo `ephemeral` ở `App.tsx` thêm nút "Save a backup file" gọi `exportBackup(store, 'family', …)`.

## Risks / Trade-offs

- [iOS: app thêm ra màn hình chính có vùng lưu riêng với Safari] → About và mục Backup ghi một dòng: "On iPhone and iPad, the Home Screen app keeps its own data. Use a backup file to move it."; task thủ công thử chuyển dữ liệu bằng tệp.
- [Tải tệp trên iOS mở trình xem thay vì lưu] → `download` được Safari hỗ trợ; task thủ công thử trên iPhone thật; nếu lỗi, ghi vào nghiệm thu và cân nhắc `navigator.share` ở bản sau.
- [Tệp lớn khi lịch sử dài] → giới hạn 5 MB; vượt thì báo và gợi ý xuất từng bé (§7.4); đo kích thước với bộ thử 2 hồ sơ × 30 đề ở test.
- [Bản sao làm hai hồ sơ trông giống nhau] → tên "(copy)" và avatar hiện ở bản xem trước và màn chọn người chơi.

## Migration Plan

Không đổi khóa hay bản ghi. Tệp do bản này tạo có `schemaVersion: 1`; bản sau đổi schema phải thêm bộ chuyển đổi 1 → 2 và test chạy hai lần không đổi thêm (B06).

## Quyết định khi áp (apply)

- Tiêu đề mục là "Backup" (giống các mục Hub khác: tiêu đề = tên mục), dòng phụ và hộp cảnh báo, hai thẻ Export / Restore và vùng viền đứt như PHASE-5 `p5-d-09`. Bỏ nút "Print" của prototype (không thuộc spec). Nút dùng `.primary` / `.outline` như prototype.
- Ô chọn tệp là `<input type="file" hidden>` sau nút "Restore from a file" (D7) thay cho ô chọn tệp gốc của trình duyệt trong prototype: cùng cỡ 48 px, dùng được bằng bàn phím.
- Thông báo lỗi cố định: "This file is too big. Export one player at a time.", "This file is not a Little Explorer backup.", "This backup is from a newer version of the app.", "This file has been changed or damaged." (checksum sai, hoặc bản ghi sai kiểu, sai `profileId`, liên kết sang hồ sơ khác, khóa lạ), "This backup has the same player twice.", "This backup has no players.", "There can be up to 20 players.". Tệp "player" có ≠ 1 hồ sơ → "changed or damaged".
- Giới hạn 5 MB = 5 × 1024 × 1024 byte; kiểm `file.size` trước khi đọc và kiểm lại độ dài chuỗi trong `checkBackup`.
- Hồ sơ trong tệp được dựng lại chỉ với `profileId`, `displayName` (qua `cleanName`), `normalizedName`, `avatarId`, `createdAt`, `version: 1`: trường lạ trong tệp không vào máy.
- Không coi `attemptId` trùng giữa hai hồ sơ là lỗi: bản sao (D4) giữ nguyên mã lượt, nên tệp "family" có Mây và "Mây (copy)" phải nhập lại được. Liên kết chỉ lỗi khi trỏ tới mã chỉ có ở hồ sơ khác trong tệp.
- Bản sao cả khi mã hồ sơ chưa có trong danh sách nhưng đã có khóa `{profileId}:` trên máy (danh sách hồ sơ bị cách ly vì hỏng): `checkBackup(text, profiles, hasData)`. `applyRestore` kiểm lại trước khi ghi: mã đã có trong danh sách hoặc bất kỳ khóa đích nào đã tồn tại → `'failed'`, không ghi gì. Store đang `stale` → từ chối trước.
- Ghi danh sách hồ sơ bị từ chối ở bước cuối: ghi lại danh sách cũ vào bộ nhớ trang (không bao giờ `discard('profiles')`), rồi dọn các khóa vừa ghi.
- Bản xem trước: "Will be added: {tên}" / "Will be added as a copy: {tên} (copy)", dòng "n results · n rounds in progress · n reviews" (bài dở = bản nháp `status: 'in-progress'`; ảnh chụp Garden Quest không tính), ngày xuất en-GB có giờ, "App {phiên bản}". Khi không lưu được, "Restore backup" bị tắt với lý do.
- Thành công: thông báo "Restored. Choose the player to keep going." (`role="status"`), danh sách hồ sơ đọc lại từ store; không tự vào hồ sơ. Thất bại: "Restore failed. Your players are unchanged." (`role="alert"`).
- Tệp tải về dạng JSON gọn (không thụt lề) cho nhỏ; checksum tính trên dạng chuẩn hoá nên không phụ thuộc cách in.
- About thêm câu nhắc Backup và dòng về app màn hình chính trên iPhone/iPad (Risks); mục Backup cũng có dòng đó.
- Thứ tự mục Hub: … Review plan, Backup, Settings, About; chưa có hồ sơ: Backup, Settings, About (Hub vẫn mở ở Settings).
- e2e B01 so dữ liệu từng khóa trước/sau và My results; "lượt luyện mở đúng thẻ" và "cùng số hạt" suy ra từ dữ liệu bằng nhau (cả hai đều dựng lại từ bản ghi), không bấm qua UI.

### Khi verify

- **Checksum trên http thường (không có `crypto.subtle`)**: chọn SHA-256 thuần JS (`sha256` trong `src/backup.ts`, ~30 dòng, hằng FIPS 180-4) làm dự phòng khi `crypto.subtle` không có; vẫn dùng Web Crypto khi có. Lý do: cùng một kết quả nên tệp xuất trên iPad qua `vite --host` khôi phục được ở trang https và ngược lại; không phải nối thông báo lỗi vào hai chỗ (mục Backup và nút "Save a backup file" của thông báo không lưu được), và nút "Save a backup file" là lúc cần tệp nhất. Test: so với `node:crypto` ở các độ dài biên 0/55/56/63/64 và chuỗi Unicode, xuất/kiểm khi `crypto` bị gỡ; e2e gỡ `Crypto.prototype.subtle` rồi xuất + xem trước.
- **`checkBackup` không bao giờ ném lỗi**: tệp lồng quá sâu (`[[[[…`) qua được `JSON.parse` nhưng làm `canonical` tràn ngăn xếp → trước đây promise bị từ chối và màn hình im lặng. Nay mọi ngoại lệ → "This file is not a Little Explorer backup."; `file.text()` lỗi cũng thành chuỗi rỗng → cùng thông báo.
- **Không nhận dữ liệu tranh hay địa chỉ web trong bản ghi**: chuỗi bắt đầu bằng `data:`, `http(s):`, `ftp:`, `file:`, `blob:`, `javascript:`, `vbscript:`, `//`, `\\` hoặc có `;base64,` → "changed or damaged" (CLAUDE.md: không lưu base64 vào localStorage; `row.image` được dùng làm `src` của `<img>` nên không được trỏ ra ngoài máy). Đường dẫn ảnh của app là `/content/…` nên không bị ảnh hưởng.
- **Hình dạng bản ghi chặt hơn**: lượt đã nộp phải có `answers` (object) và `groups` (mảng) — `listAttempts` bỏ qua bản ghi thiếu `groups`, nên trước đây có thể nhập một lượt "biến mất"; bản nháp phải có `answers`.
- **Khóa đích phải trống thật**: `applyRestore` kiểm `store.keys('{profileId}:')` (khóa thô trên máy) trước khi đọc. Trước đây chỉ `store.read(key)`: một khóa hỏng chưa đọc được trả `null`, nếu không cất sang `quarantine:` được (đầy bộ nhớ) thì lần ghi thất bại và `discard` xoá luôn bản gốc hỏng — mất dữ liệu. Vẫn giữ bước `store.read` từng khóa để đánh dấu "không có trên máy", nhờ đó tab khác ghi cùng khóa giữa chừng làm lần ghi của ta `stale` chứ không ghi đè.
- **`discard` không xoá khóa của tab khác**: khóa trả `stale` không được thêm vào danh sách dọn (trước đây được thêm trước khi ghi, nên khóa tab kia vừa ghi bị xoá).
- **Giữ** tiêu đề "Backup" (mọi mục Hub trong app dùng tên mục làm tiêu đề: Overview, Review plan, Settings; prototype dùng câu mô tả cho mọi mục) và **giữ** việc bỏ nút "Print" (không mục Hub nào trong app có Print, không thuộc spec).
- Khôi phục ở tab thứ hai khi tab đầu đang giữ bản nháp: bản sao có mã mới nên không đụng bản nháp; tab đầu nhận sự kiện `profiles` → "This page is out of date. Reload to keep going." (cơ chế revision có sẵn), bản nháp đã lưu sau mỗi thao tác nên không mất.
- Task 5.1 (iPhone thật) để chưa đánh dấu, chuyển vào danh sách nghiệm thu của `p5-release-gate` (Data confidence).
