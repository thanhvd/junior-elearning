# Báo cáo nghiên cứu đánh giá phát âm (PHASE-6 §10, mốc 6.8)

Change `p6-pronunciation-research`, ngày 2026-12-20. Máy dev: Apple M2 Pro, 32 GiB, macOS; Docker = colima (vz, aarch64, 4 CPU, 8 GiB, dùng chung với các container khác của máy).

**Kết luận ngắn:** giữ MVP. Danh sách âm đã kiểm chứng: **rỗng**. Không mở "Pronunciation feedback (Experimental)" cho âm nào. Lý do chính: D6 cần số đo trên giọng bé thật có nhãn của người nghe có năng lực, và số đo trên iPad đích. Cả hai là việc thủ công (R3, iPad) và **chưa làm**. Những gì chạy được trên máy dev chỉ cho biết về tài nguyên và pipeline, không cho biết độ chính xác với bé.

Ký hiệu: **Not run** = chưa chạy, không có số. Mọi số dưới đây có mẫu số, không làm tròn để qua ngưỡng.

## Ranh giới với app

- Code nghiên cứu chỉ nằm trong `research/pronunciation/`. `src/`, `tsconfig.json`, cấu hình Vite của app, `build-offline.mjs` không đọc tới. Build `dist/` không đổi: build id cục bộ sau change này là `6f78976ffd7a`, giống bản live trước change.
- `npm run release-check` có kiểm mới (task 4.3): `dist/` không có `research/`, dòng Setup "Pronunciation assessment · Requires a validated acoustic model. · Planned research" giữ nguyên, không có switch, không có chữ "Experimental".
- `e2e/coach.spec.ts` có test U13 (task 5.1): dòng Setup đúng chữ, không có switch hay nút, thẻ Repeat After Me không hiện phần trăm hay điểm phát âm.
- Không có âm thanh nào của gia đình được thu, commit hay gửi đi. Clip `say`, corpus, model nằm trong `work/` (gitignore).

## R1. Licence và tái tạo recipe Kaldi GOP

**Kết quả: chạy được hết pipeline trên tập con, nhưng chưa tái tạo được số công bố** (lệch quá ±0,05 PCC, D2). R1 dùng ≈ 1 giờ 20 phút đồng hồ (21:59–23:17) trong timebox 2 giờ, gồm tải về, thử image amd64, dựng image native và hai lần chạy. Dừng ở đó: chạy toàn bộ corpus cần ≈ 4 giờ.

Licence: Kaldi Apache-2.0, SpeechOcean762 CC BY 4.0, model LibriSpeech m13 của Kaldi Apache-2.0, CMUdict BSD-2-Clause (`licences.md`). Mọi nguồn ghim trong `sources.lock.json` (digest image, URL, SHA-256).

Đã thử và vì sao đổi cách:
1. Image `kaldiasr/kaldi` ghim theo digest (`sha256:335fa60f…`, Kaldi commit `f4007661`, 2025-07) chỉ có amd64. Trên Mac M2 Pro, Docker (colima, qemu-user 7.0) chạy được image nhưng mọi lệnh tính toán của Kaldi dừng với "Illegal instruction": binary cần AVX2, qemu 7.0 không có (thử cả `QEMU_CPU=max` và `Haswell-v4`). Không bật Rosetta của colima vì phải khởi động lại VM đang chạy container khác của chủ dự án.
2. `run-gop.sh` lấy script recipe `egs/gop_speechocean762/s5` từ image ghim, rồi chạy bằng Kaldi native linux-aarch64 của conda-forge (`kaldi 5.5.1172 cpu_h68f4220_7`, numpy 2.5.5, scikit-learn 1.10.0, imbalanced-learn 0.14.2, kaldi_io 0.9.8) trong image cục bộ `little-explorer-gop:r1`.

Lệch so với recipe công bố (vì thế số không so 1:1):
- Recipe dùng nnet3 `tdnn_sp` tự huấn luyện trên LibriSpeech (nhiều ngày CPU). Ở đây dùng model chain dựng sẵn m13 (`tdnn_1d_sp`): log-posterior từ đầu `output-xent`, frame-subsampling 3, align với scale chain (acoustic 1.0, self-loop 1.0).
- Tập con chọn đều, xác định (`utils/subset_data_dir.sh`) thay cho toàn bộ 2 500 + 2 500 câu. Stage 5 (tính output của mạng) chạy ≈ 2,7 s mỗi câu với 3 job, nên toàn bộ corpus cần ≈ 4 giờ, ngoài timebox.
- Stage 14 bỏ qua (và đếm) âm của tập test mà tập train con không có: 2 âm ZH trên 5 512 ở bản 300/300, 0 ở bản 600/300.

Máy: Apple M2 Pro, Docker colima vz aarch64 4 CPU / 8 GiB, `NJ=3`.

| Lần chạy | Train / test (câu) | Align được (test) | Thời gian | Phone MSE (gop / feat) | Phone PCC (gop / feat) |
|---|---|---|---|---|---|
| Số công bố (RESULT của recipe, toàn bộ corpus, tdnn_sp) | 2 500 / 2 500 | | | 0,16 | 0,45 |
| 300/300 | 300 / 300 | 298/300 | 27 phút (stage 5: 1 626 s; các stage khác < 15 s) | 0,50 / 0,24 | 0,27 / 0,37 |
| 600/300 | 600 / 300 | 298/300 | 42 phút (stage 5: 2 474 s) | 0,55 / 0,21 | 0,27 / 0,40 |

Phân loại 3 mức của bản 300/300 (feat, 5 510 âm test): mức 0 (sai/thiếu) precision 0,30, recall 0,32 trên 130 âm; mức 1 (đúng nhưng nặng giọng) precision 0,15, recall 0,53 trên 247 âm; mức 2 (đúng) precision 0,97, recall 0,85 trên 5 133 âm. Với bản gop: mức 2 recall chỉ 0,61, tức 39 % âm đúng bị chấm thấp hơn.

- Gấp đôi tập train (300 → 600) chỉ đưa PCC của feat từ 0,37 lên 0,40, gop giữ 0,27. Khoảng cách còn lại với 0,45 nhiều khả năng do model chain m13 khác `tdnn_sp` của recipe, chưa kiểm được trong timebox.
- PCC word và utterance: **Not run** (recipe chỉ có điểm mức âm).
- Kết luận R1: pipeline Kaldi GOP chạy được trên máy dev (Linux arm64 trong Docker). Chưa chạy được trên iPad: Kaldi là binary C++ native, không có bản cho trình duyệt; muốn dùng trên iPad phải qua máy trong nhà (R4 đường 2). Kể cả số công bố (PCC 0,45 ở mức âm, trên người nói Mandarin) cũng còn xa mức đủ tin để nhận xét phát âm của bé.

## R2. Bộ từ và lexicon

- `select-words.mjs` lấy **46 từ** từ `src/content/practice/speaking.json`, không tự viết từ nào:
  - P5B: 9 từ của 4 nhóm (B: bird, banana, bread; F: frog, foot; P: pear, pen; S: skirt, sheep);
  - P5M: 8 dạng số nhiều (frogs, donkeys, shoes = `plural`; feet, mice, sheep, fish, children = `plural-irregular`). "sheep" có ở cả P5B và P5M;
  - PW: 30 từ một chữ bắt đầu bằng b, f, p, s (không tính "sh", "ph"), lần lượt từng âm theo thứ tự bank: 8 B, 7 F, 8 P, 7 S.
- `lexicon.json`: 46 từ, mỗi từ có ít nhất một biến thể en-US từ CMUdict (commit `74790861`). Validator: **0 lỗi**, **46 biến thể en-GB chờ người duyệt** (`phones: null`, `reviewedBy: null`; script không tự sinh), **1 lệch đích**: bank xếp "sheep" vào nhóm âm S nhưng âm đầu là /ʃ/ (SH). Đây là phát hiện về bank, đã ghi lại, không sửa.
- 2.3 alignment trên giọng `say` (Daniel en-GB, Samantha en-US, 92 clip): CTC forced alignment chạy được trên **92/92** clip với cả hai model của R4. Điều này **chỉ chứng minh pipeline chạy**. Alignment luôn "thành công" với âm thanh bất kỳ, đúng hay sai, nên không phải kết luận phát âm (D3; test `ctc.test.mjs` cho thấy "d ɜː d" vẫn align được vào "b ɜː d").
- Quan sát về pipeline, **không phải số đo**: trên giọng TTS người lớn rõ ràng, âm đầu mà model nghe được trong đoạn đã align trùng âm đích ở 59/92 clip (student) và 75/92 clip (lv60). Ví dụ "banana" của cả hai giọng bị nghe thành /v/ hoặc /p/ ở âm đầu. Giọng en-GB còn lệch với lexicon en-US (/æ/ so với /ɑː/ trong "banana") nên GOP rất âm. Nghĩa là: nếu đưa vào app, tỉ lệ báo sai với âm đúng có thể cao, và lexicon en-GB đã duyệt là bắt buộc.

## R3. Giọng thật và đo (thủ công)

- **Not run.** Chưa có đồng ý của phụ huynh, chưa thu âm, chưa có nhãn (task 3.1, 3.2 thủ công).
- `evaluate.mjs` sẵn sàng (task 3.3): false mispronunciation (âm đúng bị báo sai / số âm đúng), precision khi báo sai, recall, tách theo âm, nhóm giọng (bé, người lớn), cờ chất lượng âm thanh. Nhãn "unsure" được đếm riêng, không chấm. Kết luận D6 theo từng âm: "Pilot insufficient" khi dưới 30 mẫu đúng hoặc 15 mẫu sai của bé; "Not met" kèm lý do; "Meets D6 (owner decides)" chỉ khi đạt mọi ngưỡng, kể cả độ trễ iPad. So sánh ngưỡng bằng phân số chính xác.
- Tự kiểm bằng `fixtures/labels.sample.csv` (nhãn **giả**, không có audio). Đó không phải số đo.

| Âm | Bé: đúng/sai | False mispronunciation (bé) | Precision (bé) | Lệch bé−người lớn | Kết luận D6 |
|---|---|---|---|---|---|
| /b/, /f/, /p/, /s/, đuôi số nhiều | Not run | Not run | Not run | Not run | Pilot insufficient (chưa có mẫu) |

## R4. Đường tích hợp

### Đường 1: trình duyệt (prototype, máy dev)

`research/pronunciation/browser/` chạy bằng `vite --config research/pronunciation/vite.config.ts` (cổng 4174). Dùng Transformers.js 4.3.2 và ONNX Runtime Web có sẵn của app, model phoneme CTC từ tệp cục bộ, CTC forced alignment và bằng chứng kiểu GOP-NN (LPP, LPR) viết bằng TS (`ctc.ts`). Trang không dùng micro. Đo bằng `bench-r4.mjs`: Chromium của Playwright, WASM một luồng (không cross-origin isolation, giống iPad khi mở qua http), 92 clip `say` 16 kHz dài trung bình 0,70 s.

| | xlsr-53-espeak-student q4 | wav2vec2-lv-60-espeak-cv-ft q4 |
|---|---|---|
| Licence | Apache-2.0 | Apache-2.0 |
| Model | 73,3 MiB | 230,5 MiB |
| ORT WASM (dùng chung với Coach) | 25,6 MiB | 25,6 MiB |
| Nạp model (từ đĩa cục bộ) | 615 ms | 1 020 ms |
| Thời gian model mỗi clip: trung bình / trung vị / p90 / max | 441 / 445 / 496 / 560 ms | 1 068 / 1 077 / 1 184 / 1 328 ms |
| Real-time factor | 0,63 | 1,52 |
| RSS trình duyệt: nền → đỉnh (tăng thêm) | 281 → 1 044 MiB (+764) | 281 → 1 569 MiB (+1 288) |
| Clip align được | 92/92 | 92/92 |
| iPad đích | **Not run** (thủ công) | **Not run** (thủ công) |

Đánh giá:
- Chạy được cục bộ trên Mac. Độ trễ của student cho một từ ngắn (≈ 0,45 s) nằm trong ngưỡng 3 s của D6 trên Mac; iPad chậm hơn nhiều, chưa đo.
- Bộ nhớ là rủi ro lớn nhất: student cần thêm ≈ 0,75 GiB, lv60 ≈ 1,3 GiB, cộng thêm Whisper của Coach nếu chạy cùng lúc. Trên iPad có thể hết bộ nhớ.
- Độ chính xác chưa biết. Student được chưng cất **không có audio tiếng Anh** (FLEURS 10 ngôn ngữ khác), nên dù nhẹ, nó khó là lựa chọn cuối cho tiếng Anh của bé. lv60 có pretrain tiếng Anh nhưng nặng gấp ba.
- Không model nào được huấn luyện trên giọng trẻ em hay người Việt nói tiếng Anh.

### Đường 2: máy tính trong nhà (phác thảo, chưa cần quyết)

Đường 1 chưa thất bại trên máy dev, nhưng iPad chưa đo. Nếu iPad không đủ bộ nhớ hoặc độ chính xác chỉ đạt được với Kaldi GOP (R1), phương án là một dịch vụ trên máy tính trong mạng gia đình. Đây chỉ là phác thảo để chủ dự án cân nhắc, không có code nào vào app:

- **Chạy gì:** Kaldi GOP (như `run-gop.sh`, Docker arm64 hoặc amd64) sau một HTTP API nhỏ, chỉ nhận một đoạn âm thanh và từ đích đã biết, trả về bằng chứng theo âm. Không lưu âm thanh (xử lý trong bộ nhớ, xoá ngay), không log nội dung.
- **HTTPS:** chứng chỉ cục bộ do gia đình tạo (CA riêng cài trên iPad), vì trình duyệt chỉ cho micro và fetch an toàn trên HTTPS.
- **Xác thực:** ghép thiết bị bằng mã một lần hiện trên máy tính; iPad giữ token theo profile; token thu hồi được.
- **Privacy:** chỉ trong LAN, không mở ra Internet, không gửi tên hay profileId, chỉ gửi từ đích và âm thanh của lần thử đó.
- **Phải sửa CLAUDE.md** (cần một change mới có phụ huynh duyệt): "No server, no cloud AI", "Local AI only … no server inference", "No audio leaves the device", CSP `connect-src 'self'` (phải thêm địa chỉ máy trong LAN), Permissions/consent của Setup, và nội dung "Your voice is processed on this device."
- Chi phí: một máy luôn bật, cài đặt chứng chỉ trên iPad, bảo trì. Khó hơn đường 1 nhiều với một gia đình.

## Âm đã kiểm chứng

**Không có.** Không âm nào có số đo held-out trên giọng bé (D6). Mọi âm: Pilot insufficient.

## Khuyến nghị

1. **Giữ MVP.** Dòng Setup "Pronunciation assessment · Requires a validated acoustic model. · Planned research" giữ nguyên. Không có công tắc Experimental, không có điểm phát âm. Thẻ phát âm vẫn là nghe mẫu, nói lại, kiểm từ, nghe lại giọng mình và Parent check.
2. Nếu chủ dự án muốn đi tiếp (không bắt buộc cho release):
   - a. Người duyệt viết và ký 46 biến thể en-GB trong `lexicon.json`, và quyết định cách xử lý "sheep" trong nhóm S của P5B.
   - b. Đo đường 1 trên iPad đích (README, mục "Đo trên iPad"). Nếu hết bộ nhớ hoặc trung bình > 3 s thì đường 1 dừng ở đây.
   - c. Chỉ khi (b) đạt: R3 với đồng ý của phụ huynh, giọng bé + người lớn đối chứng, nhãn kín, chia held-out theo người nói, chạy `evaluate.mjs`. Cần ít nhất 30 mẫu đúng và 15 mẫu sai của bé **cho mỗi âm**: với một bé, đó là nhiều buổi thu.
   - d. Chỉ mở một âm khi `evaluate.mjs` ghi "Meets D6" cho âm đó. Khi đó tạo change mới (UI, flag `experimental.pronunciation`, consent phụ huynh, test). Phản hồi chỉ ở dạng "Practice this sound" hoặc "Listen and try again", không bao giờ có phần trăm.
3. Ngưỡng D6 là đề xuất. Chủ dự án duyệt ở task 5.3, cùng cập nhật `docs/PHASE-6.md` §10 trên máy mình.

## Cách tái tạo

Xem `README.md`. Tóm tắt: `run-gop.sh` (R1), `select-words.mjs` (R2), `bench-r4.mjs` (R4 và 2.3), `evaluate.mjs` (R3), `node --test 'research/pronunciation/*.test.mjs'`. Mọi nguồn ghim trong `sources.lock.json`, licence trong `licences.md`.
