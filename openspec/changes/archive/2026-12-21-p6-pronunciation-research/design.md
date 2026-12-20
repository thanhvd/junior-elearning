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

## Quyết định khi áp

- **QA1. Timebox R1 = 2 giờ, không phải 6.** Commander giới hạn R1 khoảng 2 giờ đồng hồ. Kết quả và điểm dừng ghi trong `research/pronunciation/report.md` §R1.
- **QA2. Kaldi native thay cho image amd64.** `kaldiasr/kaldi` (digest `sha256:335fa60f…`, Kaldi commit `f4007661`) chỉ có amd64 và binary cần AVX2. Docker trên máy dev (colima, vz, qemu-user 7.0) không có AVX2 nên mọi lệnh tính toán của Kaldi dừng với "Illegal instruction" (đã thử `QEMU_CPU=max` và `Haswell-v4`). Không đổi cấu hình colima của chủ dự án (Rosetta) vì máy đang chạy container khác. `run-gop.sh` lấy script recipe từ image ghim, chạy bằng Kaldi native linux-aarch64 của conda-forge (`kaldi 5.5.1172 cpu_h68f4220_7`) trong image cục bộ `little-explorer-gop:r1`.
- **QA3. Acoustic model của R1 là chain m13.** Recipe cần nnet3 `tdnn_sp` tự huấn luyện trên LibriSpeech (nhiều ngày CPU, ngoài timebox). Dùng model chain LibriSpeech dựng sẵn của Kaldi (m13, Apache-2.0): log-posterior lấy từ đầu `output-xent`, frame-subsampling 3, align với scale của chain (acoustic 1.0, self-loop 1.0). Chạy trên tập con 300 + 300 rồi 600 + 300 câu (chọn đều, xác định), dừng ở ≈ 1 giờ 20 phút. Vì vậy số PCC không so được 1:1 với RESULT của recipe; report ghi rõ.
- **QA4. Số công bố để so là RESULT của recipe** (phone-level MSE 0.16, Corr 0.45 trên toàn bộ test). Recipe không tạo điểm word/utterance, nên PCC word/utterance ghi Not run.
- **QA5. Bộ từ R2.** 46 từ: 9 từ P5B (cả bốn nhóm B, F, P, S), 8 từ P5M (dạng số nhiều trong bank; `plural` khi kết thúc bằng "s", còn lại `plural-irregular`), 30 từ PW một chữ bắt đầu bằng b, f, p, s (không tính "sh", "ph"), lấy theo thứ tự bank lần lượt từng âm cho cân bằng. Đuôi số nhiều chỉ lấy từ P5M: không đoán số nhiều từ chính tả của PW ("dress", "tennis").
- **QA6. Lexicon.** en-US chép nguyên CMUdict (commit `74790861`), `reviewedBy: "cmudict"` nghĩa là chưa có người duyệt của dự án. en-GB để `phones: null`, `reviewedBy: null` cho người duyệt, không để script tự sinh. Validator báo 46 biến thể en-GB chờ duyệt và 1 lệch đích: bank xếp "sheep" vào nhóm S nhưng âm đầu là SH. Ghi lại, không sửa bank.
- **QA7. R4 đường 1 dùng hai model phoneme CTC có licence Apache-2.0.** `air-air/xlsr-53-espeak-student-ONNX` (q4, 73 MiB) và `onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX` (q4, 230 MiB), ghim revision và SHA-256. Chạy bằng Transformers.js và ONNX Runtime Web sẵn có của app (không thêm dependency). Prototype không dùng micro: chạy trên clip `say` trong `work/say/`. Alignment và GOP viết bằng TS trong `research/pronunciation/browser/ctc.ts`, test bằng `node --test` (Node tự bỏ kiểu TS).
- **QA8. Test U13 ở `e2e/coach.spec.ts`.** Thêm một test mở Setup qua nav của Coach: dòng Pronunciation đúng ba chữ, không có switch hay nút, không có chữ "Experimental"; một thẻ Repeat After Me không hiện phần trăm hay điểm phát âm. Test cũ của `e2e/setup.spec.ts` giữ nguyên.
- **QA9. release-check 4.3** thêm vào bước "dist/ holds only what the app uses": không có đường dẫn `research`, không có chuỗi `research/pronunciation`, mọi chỗ "Pronunciation assessment" trong `dist/` (trừ `dist/models`, nơi từ điển Whisper có chữ này) đi với "Requires a validated acoustic model." và "Planned research", không có "switch", và không có "Experimental" viết hoa (Transformers.js có tùy chọn `experimental_…` viết thường).
- **QA10. Clip `say` và nhãn mẫu.** Clip `say` nằm trong `work/say/` (gitignore) dù không phải giọng gia đình. `fixtures/labels.sample.csv` là nhãn giả, không có audio, ghi rõ "FIXTURE" ở dòng đầu, chỉ để tự kiểm `evaluate.mjs`.

## Verify (2026-12-21)

Agent verify kiểm độc lập, không tin báo cáo của apply.

- **D1 cô lập: đạt.** `tsconfig*.json`, `vite.config.ts` của app, `scripts/build-offline.mjs` và `src/` không nhắc tới `research/` (chỉ có chữ "Planned research" của UI). `dist/` không có tệp nào của nghiên cứu; build id cục bộ = live = `6f78976ffd7a`; live `/research/` trả 404. Vitest chỉ lấy `src/**/*.test.ts`, Playwright chỉ `e2e/`, nên test `.mjs` của nghiên cứu không lọt vào `npm test`. Bước 4.3 của release-check được thử trên bản sao `dist/` trong scratchpad (không đụng `dist/` thật): sạch → PASS; thêm `dist/research/x.js`, thêm chuỗi `research/pronunciation`, thêm "Experimental" vào một JS, đổi "Planned research" → mỗi trường hợp đều FAIL.
- **Không commit gì riêng tư hay nặng: đạt.** `git ls-files research` = 17 tệp văn bản, ≈ 99 KB (lớn nhất `lexicon.json` 18 KB). Không audio, trọng số, corpus hay giọng gia đình. `.gitignore` có `research/pronunciation/data/` và `work/`. `fixtures/labels.sample.csv` có dòng đầu "FIXTURE: synthetic rows…", không audio, không người nói thật.
- **Licence và nguồn: đạt.** Mọi tệp trong `work/dl` và `work/models` khớp SHA-256 của `sources.lock.json` (SpeechOcean762 520 MB: khớp kích thước). Card của hai model phoneme ghi `license: apache-2.0`, student có thêm tệp `LICENSE`; CMUdict `LICENSE` là BSD-2. Hai model không có licence rõ đã bị loại. Ghi chú: D2 viết recipe `egs/speechocean762/s5`, đường dẫn thật trong Kaldi là `egs/gop_speechocean762/s5` (licences.md, README, report dùng đúng).
- **Quy tắc từ: đạt.** `select-words.mjs` chạy hai lần cho kết quả giống hệt (46 từ: P5B 9, P5M 8, PW 30); cả 46 từ là giá trị chuỗi trong bank. Ghi chú: bank thật là `src/content/practice/speaking.json` (D3 và task 2.1 viết `src/content/speaking.json`; script và report dùng đúng).
- **Report trung thực: đạt.** R3 và iPad ghi Not run, mọi âm Pilot insufficient, danh sách âm đã kiểm chứng rỗng, khuyến nghị giữ MVP. Không có câu nào nói phát âm đã được kiểm chứng. Forced alignment ghi rõ chỉ chứng minh pipeline chạy. Ngưỡng D6 trong `evaluate.mjs` (5 %, 90 %, 30/15, 5 điểm, 3 000 ms) khớp D6. Số PCC 0,27 (gop) / 0,40 (feat) của bản 600/300 khớp log `work/run-gop-600.log`. Chạy lại `bench-r4.mjs student`: 92/92 clip, trung bình 422 ms, +791 MiB, gần số trong report (441 ms, +764 MiB).
- **Hành vi app (D7): đạt.** Dòng Setup đúng "Pronunciation assessment · Requires a validated acoustic model. · Planned research", không switch. Không có "Experimental" trong `src/` hay JS đã build; không có điểm phát âm (chỉ câu "Pronunciation scores are unavailable in the MVP…"). `expect(` = 3 559 (3 548 trước apply).

### Lỗi đã sửa

- **V1. Server prototype R4 phục vụ cả repo ra LAN.** README bảo chạy `vite --config research/pronunciation/vite.config.ts --host` để đo trên iPad. Vite mặc định cho `/@fs/` đọc mọi tệp dưới gốc workspace (thư mục có `package.json`, tức cả repo): đã thử trên :4174, `/@fs/…/docs/PLAN.md`, `src/content/…` và `research/pronunciation/work/…` đều trả 200. Với `--host`, máy khác trong Wi‑Fi đọc được `docs/` (đáp án, tài liệu gốc) và `data/` (giọng bé khi làm R3). Sửa: `server.fs.allow` chỉ gồm `browser/` và `node_modules`. Test mới `research/pronunciation/vite-config.test.mjs` (fail trước khi sửa, pass sau). `bench-r4.mjs student` vẫn chạy đủ 92/92. README mục "Đo trên iPad" thêm: chỉ dùng ở Wi‑Fi nhà, những gì được phục vụ, trang không gửi gì ra ngoài.

### Quyết định

- Task thủ công 3.1, 3.2, 4.1b, 5.3 để trống, ghi "manual — owner".
- Không sửa đường dẫn bank và recipe trong D2/D3/task 2.1: chỉ là chữ trong kế hoạch, code dùng đúng; ghi ở đây.
