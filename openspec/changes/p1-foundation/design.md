# Design

## Context

Repo chưa có mã. Nguyên mẫu `docs/PHASE-1.html` là một tệp JS thuần, đã có 4 tranh đã cắt, tọa độ vùng chạm theo phần trăm và luồng hồ sơ/nháp chạy được. Hai MP3 gốc nằm ở `docs/mock-test-2/`. Repo private, `docs/` sẽ bị ignore. Động cơ và phạm vi: xem `proposal.md`. Yêu cầu: xem `specs/`.

Ràng buộc chính:

- Chạy trên Chrome máy tính, Safari iPad và điện thoại; dev server được mở từ iPad qua LAN (http, không phải secure context).
- Hai change sau (`p1-interactions`, `p1-scoring-history`) cắm vào khung chặng, bản nháp và kho lưu của change này mà không sửa hợp đồng.

## Goals / Non-Goals

**Goals:**
- Ít tệp, ít phụ thuộc, logic lưu trữ và phiên học là hàm thuần test được bằng Vitest không cần DOM.
- Hợp đồng dữ liệu (nội dung, bản nháp, khóa) đủ ổn định cho Phase 2 dùng lại.

**Non-Goals:**
- Không làm màn chơi thật: màn chặng chỉ có khung và một vùng trống để `p1-interactions` gắn thành phần.
- Không có thư viện schema, router, state manager, CSS framework, i18n.
- Không PWA, không service worker (Phase 5).

## Decisions

### D1. Cấu trúc thư mục

```
public/content/discovery-garden/   classroom.jpg trucks.jpg goat.jpg plant.png
                                   track-07.mp3 track-10.mp3
src/content/discovery-garden.json  nội dung + đáp án
src/content/types.ts               kiểu TS cho nội dung và câu trả lời
src/content/content.test.ts        kiểm tra nội dung (chặn build)
src/storage.ts (+ .test.ts)        đọc/ghi hk1:v1:*, revision, cách ly, lỗi ghi
src/profiles.ts (+ .test.ts)       chuẩn hóa tên, tạo/sửa/tìm trùng
src/session.ts (+ .test.ts)        reducer lượt học, tiến độ
src/App.tsx                        useReducer + chọn màn theo state.screen
src/screens/                       Welcome, Players, Garden, Stage
src/ui/                            Button, Dialog, Avatar, ProgressBar, Notice
src/styles.css
scripts/extract-phase1-assets.mjs
e2e/                               Playwright
```

Tranh và MP3 nằm trong `public/` để JSON tham chiếu bằng đường dẫn chuỗi; kiểm tra nội dung dùng `fs` để xác nhận tệp tồn tại. Thay thế đã cân nhắc: `import` ảnh qua Vite để có hash. Không cần cho 6 tệp và làm JSON phải thành TS.

### D2. Nội dung là JSON + kiểu TS + một bài test

`discovery-garden.json` được `import` và ép kiểu `Content`. `content.test.ts` kiểm tra mọi điều trong spec `content-catalog` (mã trùng, tệp thiếu, tọa độ, đoạn audio, tham chiếu đáp án, ví dụ, đủ 4 dạng). Script `build` là `vitest run && tsc -b && vite build`, nên test lỗi chặn build. Thay thế: zod. Thêm phụ thuộc cho 15 ý không đáng; xem lại ở Phase 2–3 khi ngân hàng câu lớn.

Hình dạng tóm tắt:

```
Content { testId, contentVersion, groups: Group[] }
Group   { id, type: match|colour|spell|label, subject: english|science,
          title, instruction, source, image, audio?, items: Item[], ...theo dạng }
match:  names[], people[{id,label,at:[x,y]}], example{name,personId}, key{name→personId}
colour: colours[], targets[{id,label,at}], example{targetId,colour}, key{targetId→colour}
spell:  tiles[{id,letter}], slots: 4, key: "goat"
label:  labels[{id,word}], slots[{id,at}], key{slotId→labelId}
Item    { id, source, clip?: {start,end} }   // mỗi ý chấm điểm
```

Mỗi ý nghe mang `clip` để `p1-interactions` phát đúng đoạn; ý không phải câu hỏi theo vị trí, đáp án nằm ở `key` của nhóm (quyết định ghép theo cặp).

### D3. Tài nguyên lấy từ nguyên mẫu

`scripts/extract-phase1-assets.mjs` đọc `docs/PHASE-1.html`, tìm `media={classroom,trucks,goat,plant}`, giải base64 ra 4 tệp; chép nguyên Track 07 và Track 10 từ `docs/mock-test-2/`. Chạy một lần, kết quả commit. Tọa độ `spots` (phần trăm) và mốc giây ở PHASE-1 §4 được chép tay vào JSON, chia 100. Thay thế: cắt lại tranh từ PDF/DOCX. Phải đo lại toàn bộ tọa độ, không có lợi ích ở Phase 1.

Script so kích thước ảnh trích ra với tỉ lệ khung `800×500` mà nguyên mẫu dùng cho lớp SVG nối tên; nếu khác, ghi cảnh báo để kiểm tra lại tọa độ khi làm `p1-interactions`.

### D4. Kho lưu

Mỗi giá trị là phong bì `{ v: 1, rev: number, data }`. API:

```
read(key)             -> { data, rev } | null      // hỏng -> cách ly, trả null
write(key, data, rev) -> ok | stale | failed       // so rev trong bộ nhớ trước khi ghi
onExternalChange(cb)                                // sự kiện 'storage' cho khóa hk1:v1:*
```

- **Lỗi ghi:** `failed` → giữ bản trong `Map` bộ nhớ của trang, bật cờ `ephemeral`, hiện Notice. Không xóa khóa nào.
- **Stale:** `stale` hoặc sự kiện `storage` trên khóa của hồ sơ đang chọn → state `stale: true`, Notice yêu cầu tải lại, reducer bỏ qua mọi thao tác ghi.
- **Cách ly:** JSON hỏng hoặc `v` không hỗ trợ → chép chuỗi gốc sang `hk1:v1:quarantine:{key}:{timestamp}` rồi coi như không có. Không bao giờ ghi lên khóa gốc trước khi đã cách ly xong.

Thay thế: IndexedDB. Bất đồng bộ, phức tạp hơn, dữ liệu Phase 1 chỉ vài KB.

### D5. Mã ngẫu nhiên

`profileId`, `attemptId` sinh bằng `crypto.getRandomValues` (16 byte, hex). Không dùng `crypto.randomUUID` vì không có khi mở dev server qua http từ iPad.

### D6. Chuẩn hóa tên

`displayName = s.normalize('NFC').trim().replace(/\s+/g, ' ')`; `normalizedName = displayName.toLowerCase()`. Không bỏ dấu. Trùng = cùng `normalizedName`. `maxLength = 28` trên ô nhập, giống nguyên mẫu.

### D7. State ứng dụng

Một `useReducer` ở `App` với `screen: 'welcome' | 'players' | 'garden' | 'stage'`, `profileId`, `draft`, `stale`, `ephemeral`. Reducer thuần, hiệu ứng ghi lưu trữ chạy sau mỗi action thuộc nhóm "đã xác nhận". Lựa chọn tạm (tên/màu/nhãn đang cầm) là state cục bộ của màn chặng, không vào reducer, nên không bao giờ được lưu. Thay thế: React Router, Zustand. 4 màn không cần.

### D8. Tiến độ

`progress(group, answer)`: match/colour/label → `min(số khóa đã đặt không phải ví dụ, items.length)`; spell → `1` khi đủ 4 ô, ngược lại `0`. Hàm thuần trong `session.ts`, dùng chung cho Garden và sau này cho màn Check your answers.

### D9. Giao diện

Một `styles.css` với biến màu từ PHASE-1 §3 (#193958, #008363, #315FD0). Bố cục dọc ở chiều rộng < 900 px, cạnh nhau ở ≥ 900 px. Nút tối thiểu 48 × 48 px. `Dialog` dùng `<dialog>` gốc (Escape đóng sẵn). Avatar dùng lại SVG Fox/Rabbit/Panda/Cat của nguyên mẫu. Trang lỗi là một ErrorBoundary hiển thị "Something went wrong. Reload the page." và không xóa dữ liệu.

### D10. Kiểm thử

- Vitest (môi trường node, localStorage giả bằng `Map`, có chế độ ném lỗi): `storage`, `profiles`, `session`, `content`.
- Playwright với Chromium và WebKit: P01, P02, P03 (phần dữ liệu), P15 (chặn `setItem`), P16 (hai trang cùng context), P19, tải lại giữa chừng, bốn khung hình ở PHASE-1 §3.

## Risks / Trade-offs

- [Safari xóa localStorage của trang không dùng sau 7 ngày (ITP)] → Ghi rõ trong "For parents". Sao lưu/khôi phục và PWA ở Phase 5.
- [Ảnh trích từ nguyên mẫu đã bị nén lại so với bản gốc] → Chấp nhận cho Phase 1; Phase 2 cắt lại tranh đầy đủ từ đề gốc khi nhập Mock 2.
- [Tọa độ phần trăm của nguyên mẫu có thể lệch so với khung ảnh thật] → Script cảnh báo khi tỉ lệ khác; `p1-interactions` xác nhận trên máy thật.
- [Sự kiện `storage` không bắn trong chính tab ghi] → Phát hiện tranh chấp cùng tab dựa vào so `rev` khi ghi, sự kiện chỉ dùng để báo sớm.
- [Không có thư viện schema] → Kiểu TS bắt lỗi khi dev; test nội dung bắt lỗi dữ liệu. Đủ cho một tệp JSON.

## Migration Plan

Không có dữ liệu sản phẩm cũ. Không import khóa `littleExplorer:*` của nguyên mẫu. Phong bì có `v: 1` để Phase sau thêm bước nâng cấp: đọc `v` cũ, chuyển đổi, ghi `v` mới; bản không chuyển được thì cách ly theo D4.

## Open Questions

- Nơi deploy và domain cố định: quyết định ở Phase 5, không ảnh hưởng change này.
