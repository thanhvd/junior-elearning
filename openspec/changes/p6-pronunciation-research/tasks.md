# Tasks

Timebox 20–32 giờ (§9 6.8). Bắt đầu sau khi `p6-verification-pilot` có số benchmark MVP. Thiết kế: U13 của `openspec/changes/archive/2026-12-20-p6-coach-ui-games/design-inventory.md` (task 5.1).

## 1. R1: licence và tái tạo (4–6 giờ)

- [ ] 1.1 `research/pronunciation/README.md` (mục đích, ranh giới với app, cách chạy) và `.gitignore` (`research/pronunciation/data/`, `research/pronunciation/work/`)
- [ ] 1.2 `research/pronunciation/licences.md` (Kaldi, SpeechOcean762, CMUdict, mọi model sẵn có, kèm phiên bản/commit) và `sources.lock.json` (URL + SHA-256)
- [ ] 1.3 `research/pronunciation/run-gop.sh`: Docker `kaldiasr/kaldi` ghim theo digest, recipe `egs/speechocean762/s5`. Ghi PCC phone/word/utterance so với số công bố, phần cứng và thời gian vào `report.md` §R1. Quá 6 giờ thì dừng và ghi lý do (D2, Rủi ro)

## 2. R2: bộ từ và lexicon (6–10 giờ)

- [ ] 2.1 `research/pronunciation/select-words.mjs`: lấy từ đích P5B, P5M và tập con PW từ `src/content/speaking.json` theo âm /b/ /f/ /p/ /s/ và đuôi số nhiều. Kèm test nhỏ (`node --test`): danh sách xác định, mọi từ có trong bank
- [ ] 2.2 `research/pronunciation/lexicon.json` (en-GB và en-US, `source`, `reviewedBy`). Validator trong cùng script: mọi từ đã chọn có ít nhất một biến thể, âm vị thuộc bảng ký hiệu
- [ ] 2.3 Thử forced alignment trên giọng `say` để kiểm pipeline (không đo). Ghi rõ trong report là alignment không phải kết luận phát âm

## 3. R3: mẫu giọng thật và đo (6–10 giờ, thủ công)

- [ ] 3.1 **Thủ công:** ghi đồng ý của phụ huynh. Thu âm bé, người lớn đối chứng (và trẻ khác nếu có đồng ý) đọc bộ từ R2 bằng recorder 6.2 (dev export cục bộ), lưu ở `data/`
- [ ] 3.2 **Thủ công:** người nghe có năng lực gán nhãn kín từng âm đích (đúng, sai, không chắc). Chia dev/held-out theo người nói
- [ ] 3.3 `research/pronunciation/evaluate.mjs`: false mispronunciation, precision, recall theo âm, nhóm giọng và cờ chất lượng, có mẫu số. Chạy trên held-out, ghi `report.md` §R3

## 4. R4: đường tích hợp (4–6 giờ)

- [ ] 4.1 Prototype trình duyệt (D5 đường 1) trong `research/pronunciation/browser/` với `vite.config.ts` riêng. Đo dung lượng, độ trễ và bộ nhớ trên máy dev. **Thủ công:** đo trên iPad
- [ ] 4.2 Nếu đường 1 không đạt: viết đề xuất máy LAN (D5 đường 2) trong `report.md` §R4, gồm xác thực, HTTPS, privacy và các quy tắc CLAUDE.md phải sửa. Không viết code vào app
- [ ] 4.3 `scripts/release-check.sh`: kiểm `dist/` không có `research/` và không có chuỗi "Experimental" ở dòng Pronunciation

## 5. Kết luận

- [ ] 5.1 Chính sách U13 (D7): xác nhận dòng Setup "Pronunciation assessment · Requires a validated acoustic model. · Planned research" vẫn như design. `e2e/coach.spec.ts` khẳng định không có công tắc Experimental và không có điểm phát âm. Chỉ đề xuất mở khi D6 đạt
- [ ] 5.2 `research/pronunciation/report.md`: cách tái tạo, số đo held-out, độ khả thi trên thiết bị, danh sách âm đã kiểm chứng (có thể rỗng), khuyến nghị (mở Experimental cho âm nào, hoặc giữ MVP)
- [ ] 5.3 **Thủ công:** chủ dự án đọc report, quyết định và cập nhật `docs/PHASE-6.md` §10 ở máy mình. Nếu mở tính năng thì tạo change mới (UI, flag `experimental.pronunciation`, consent phụ huynh, test)
