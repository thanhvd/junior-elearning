# Design

## Bối cảnh

Đây là timebox nghiên cứu theo §10 của PHASE-6 (R1–R4, 20–32 giờ). Release MVP (6.0–6.7) không phụ thuộc vào change này. Setup của Coach đã hiện dòng "Pronunciation assessment" với nhãn "Planned research" (design PHASE-6.html, inventory U13, task LI 7.1). Change này không đổi dòng đó, chỉ ghi chính sách khi nào được đổi.

## Quyết định

### D1. Nghiên cứu nằm ngoài app

Mọi script, notebook, lexicon và prototype nằm trong `research/pronunciation/`. Thư mục này không được `tsconfig.app.json`, Vite hay `build-offline.mjs` đọc tới. Có một test trong `release-check` khẳng định `dist/` không chứa `research/`. Lý do: CLAUDE.md cấm gửi dữ liệu ra ngoài và mọi thứ chạy trên thiết bị. Một Kaldi service, dù chạy trong mạng gia đình, vẫn là thay đổi kiến trúc nên cần một change riêng có phụ huynh duyệt.

### D2. R1: licence và tái tạo

- Kaldi: Apache-2.0. Ghim commit của image `kaldiasr/kaldi` (Docker, chạy trên máy dev; Apple Silicon dùng emulation amd64 hoặc tự build, ghi lại cách nào đã chạy).
- SpeechOcean762: CC BY 4.0 (OpenSLR 101). Tải về `research/pronunciation/work/` (không commit), ghi SHA-256 vào `research/pronunciation/sources.lock.json`.
- Recipe: `egs/speechocean762/s5` (GOP). Ghi lệnh, thời gian, phần cứng và PCC phone/word/utterance so với số công bố. Lệch quá ±0.05 PCC → ghi rõ là chưa tái tạo được.
- Có model đã huấn luyện sẵn nào dùng được (ví dụ phoneme CTC ONNX cho R4) thì kiểm licence từng model, ghi vào `licences.md` của nghiên cứu. Không có licence rõ → không dùng.

### D3. R2: bộ từ và lexicon

- Bộ từ: mọi từ đích của P5B (4 thẻ) và P5M (8 thẻ) cùng khoảng 30 từ PW có âm /b/, /f/, /p/, /s/ hoặc đuôi số nhiều, lấy tự động từ bank (`src/content/speaking.json`) bằng script `research/pronunciation/select-words.mjs`. Không tự viết từ mới.
- Lexicon `research/pronunciation/lexicon.json`: mỗi từ có biến thể ARPAbet/IPA en-GB và en-US. Nguồn là CMUdict (BSD-2), với en-GB được người duyệt bổ sung. Mỗi biến thể có `source` và `reviewedBy`.
- Forced alignment chỉ chạy khi audio có đúng từ đích (theo nhãn người nghe). Alignment thành công không được dùng làm kết luận phát âm đúng.

### D4. R3: dữ liệu giọng thật (thủ công)

- Có đồng ý bằng văn bản của phụ huynh trong nhật ký (dùng lại mẫu đồng ý của `p6-verification-pilot`). Âm thanh lưu trong `research/pronunciation/data/` (gitignore), không tải lên đâu cả, xoá sau khi xong theo ngày ghi trong report.
- Có bé (giọng chính), người lớn đối chứng (bố mẹ), và nếu có đồng ý thì 1–2 trẻ khác. Không có giọng TTS làm chuẩn. Giọng `say` chỉ dùng để thử pipeline chạy, không dùng để đo.
- Nhãn: người nghe có năng lực (giáo viên tiếng Anh, hoặc phụ huynh theo hướng dẫn nhãn) gán từng âm vị đích là đúng, sai hoặc không chắc, gán kín trước khi chạy model. Chia tập dev và held-out theo người nói.
- Chỉ số: false mispronunciation rate (âm đúng bị báo sai), precision khi báo sai, recall, tách theo nhóm giọng (bé, người lớn) và theo chất lượng âm thanh (cờ của `p6-audio-recorder`). Có mẫu số, không làm tròn để qua ngưỡng.

### D5. R4: đường tích hợp

Theo thứ tự ưu tiên:
1. Trình duyệt: model phoneme CTC ONNX nhỏ chạy bằng `onnxruntime-web` (đã có từ 6.1) cộng với alignment và GOP viết bằng TS. Prototype `research/pronunciation/browser/index.html`, mở bằng `vite --config research/pronunciation/vite.config.ts`. Đo dung lượng, độ trễ trên máy dev và iPad (thủ công), bộ nhớ.
2. Máy tính trong nhà: viết đề xuất (không code vào app) gồm Kaldi chạy ở máy LAN, HTTPS với chứng chỉ cục bộ, cặp thiết bị bằng mã, âm thanh không lưu, ghi rõ những gì CLAUDE.md phải sửa. Chủ dự án tự quyết.
3. Không khả thi → giữ nguyên MVP.

### D6. Tiêu chí bằng chứng để mở Experimental

Chỉ đề xuất mở công tắc "Pronunciation feedback (Experimental)" cho một âm khi trên held-out giọng bé có: false mispronunciation ≤ 5%, precision ≥ 90% khi báo sai, ít nhất 30 mẫu đúng và 15 mẫu sai cho âm đó, độ lệch false mispronunciation giữa bé và người lớn ≤ 5 điểm, và chạy được cục bộ trên iPad đích với độ trễ trung bình ≤ 3 s. Phản hồi chỉ ở dạng "Practice this sound" hoặc "Listen and try again" (§10.2). Không bao giờ hiện điểm phần trăm. Ngưỡng là đề xuất. Chủ dự án duyệt trong report trước khi một change mới được tạo.

### D7. Hành vi app khi chưa đạt

Dòng U13 vẫn như design. Repeat After Me vẫn là nghe mẫu, nói lại, kiểm từ và nghe lại giọng mình. Nhiệm vụ phát âm vẫn chuyển sang Parent check. Test hiện có (`e2e/coach.spec.ts` U13) khẳng định không có công tắc Experimental và không có điểm phát âm.

## Rủi ro

- Recipe Kaldi khó chạy trên Apple Silicon. Nếu sau 6 giờ vẫn chưa chạy được thì dừng R1, ghi lại, và chuyển sang làm R4 bằng đường 1.
- Ít mẫu giọng bé nên không đủ thống kê. Khi đó report ghi "Pilot insufficient" và không mở tính năng.

## Lệch so với design (cần user duyệt)

Không có. Change này không đổi UI.
