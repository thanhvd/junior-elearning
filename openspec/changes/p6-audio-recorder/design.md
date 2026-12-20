# Design

## Context

- `src/audio.ts`: một phần tử Audio cho MP3, `speak()` dùng `speechSynthesis`, `stopAudio()`. Chưa có `getUserMedia` ở đâu trong app (e2e `coach-flag.spec.ts` của 6.0 kiểm).
- CSP build: `media-src 'self' blob:` (phát lại object URL được), `connect-src 'self'`. Micro cần secure context (HTTPS hoặc localhost) — site thật là HTTPS; nginx thêm `Permissions-Policy: microphone=(self)` ở `p6-local-inference`.
- Chrome thu `audio/webm;codecs=opus`, Safari/iPadOS thu `audio/mp4` (AAC). Playwright Chromium có `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream --use-file-for-fake-audio-capture=<wav>`; WebKit của Playwright không có micro giả.

## Goals / Non-Goals

**Goals:** mọi đường hủy đều dừng track; không có quyền micro nào trước chạm; PCM đúng chuẩn; test chạy được trên Chromium (micro giả bằng tệp) và WebKit (stream tổng hợp).

**Non-Goals:** VAD bằng model (chỉ thêm nếu benchmark cần, §5.2); giao diện Coach (`p6-coach-ui-games`).

## Decisions

### D1. Token vòng đời thay vì cờ

Mỗi `startCapture` nhận `VoiceContext` (có `epoch`) và tạo một token. `getUserMedia` trả về: nếu token đã bị hủy (Cancel, đổi thẻ, đổi người, ẩn trang, tắt Coach) thì `stream.getTracks().forEach(t => t.stop())` và trả `cancelled`, không tạo `MediaRecorder` (A03). `cancel()` luôn: dừng recorder, dừng track, ngắt node, `close()` AudioContext, xoá hẹn giờ. `visibilitychange` → hidden và `pagehide` gọi `cancelAll()` (A10, inventory G18). Lý do: một chỗ dọn, kiểm được bằng mock.

### D2. Giới hạn thời gian theo hình dạng câu trả lời

`maxMs`: 6 000 (từ đơn), 12 000 (cụm), 20 000 (mở) — lấy từ kind của rubric (`p6-coverage-evaluation`); trước khi có rubric dùng 12 000. Đếm lên, bé bấm "Done speaking"; chạm hạn thì tự dừng và xử lý như Done (không tự kết luận sai, §5.2). Blob > 8 MiB → giải phóng, lỗi `too-large` ("Let's speak again.").

### D3. Chuẩn bị PCM

`stop()` chờ `dataavailable` cuối rồi mới ghép Blob đúng MIME thực tế. `prepareAudio`: `decodeAudioData` (AudioContext tạm, đóng ngay), downmix trung bình các kênh, `OfflineAudioContext(1, ceil(duration×16000), 16000)` render; kiểm `Number.isFinite` từng mẫu; > 320 000 mẫu → `too-long`. Kết quả `{ ok: true, pcm: Float32Array, durationMs, qualityFlags }` hoặc `{ ok: false, error }`.

### D4. Cổng chất lượng là seed, không phải chuẩn

`quality(pcm)` trả cờ: `silent` (mọi mẫu 0 hoặc RMS < −60 dBFS), `quiet` (RMS < −45 dBFS), `clipped` (≥ 3% khung 20 ms có |x| ≥ 0.99), `short` (< 300 ms có tiếng; áp: 200 ms, xem "Quyết định khi áp"), `voicedMs`. `silent`/`short`/lỗi decode → không gọi ASR, kết quả kỹ thuật ("Let's speak again." / "Move a little closer to the microphone."). `quiet`/`clipped` chỉ là cờ gửi kèm evidence; chặn hay không do policy sau benchmark (§5.2 "chỉ chặn lỗi mềm dựa trên kết quả benchmark"). Không bao giờ là điểm phát âm.

### D5. Nghe lại

`replay.ts`: giữ đúng một `{ blob, url }`; `setLatest(blob)` revoke URL cũ; `play()` dùng phần tử Audio riêng (không phá MP3 của đề); `clear()` khi rời thẻ/Next/Cancel/đổi người. Không ghi blob vào đâu cả (A13).

### D6. Kiểm thử không cần trẻ thật

- Vitest: mock `navigator.mediaDevices`, `MediaRecorder`, `AudioContext`/`OfflineAudioContext` (lớp giả tối thiểu trong test), WAV tạo bằng `wav.ts` (sine 440 Hz 44.1 kHz/48 kHz stereo, im lặng, NaN, cắt).
- Chromium e2e: mỗi ca mở trình duyệt riêng bằng `chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=test-results/voice/<id>.wav%noloop'] })` (cờ theo lần khởi chạy nên không dùng project chung); bỏ qua kèm thông báo nếu thiếu WAV (chạy `scripts/make-voice-fixtures.sh`).
- WebKit e2e: `addInitScript` thay `getUserMedia` bằng stream từ `OscillatorNode → MediaStreamAudioDestinationNode`, có hẹn trễ/từ chối theo ca; WebKit thu `audio/mp4` thật nên kiểm được decode/resample của Safari.
- Ghi rõ: tín hiệu tổng hợp, không thay thử trên iPad thật (task thủ công 5.2).

## Risks / Trade-offs

- [`echoCancellation`/`noiseSuppression` làm mất âm đầu] → đo trong benchmark (`p6-verification-pilot`), có thể tắt trong policy.
- [Safari trả MIME rỗng ở `isTypeSupported`] → để trình duyệt chọn mặc định, đọc `recorder.mimeType` thực tế.

## Quyết định khi áp

Áp ngày 20/12/2026 trên `main` sau `1bd2e6f`.

### Ngưỡng chất lượng (`src/speaking/audio/quality.ts`) — seed, đo trên fixture tổng hợp

Đo bằng `quality()` trên 94 WAV của `scripts/make-voice-fixtures.sh` (giọng `say` người lớn; downmix + resample 16 kHz như `prepareAudio`). Khung 20 ms; "sàn" = phân vị 10 % mức khung; khung **có tiếng** khi ≥ max(−60 dBFS, sàn + 10 dB); `rmsDb` = RMS của các khung có tiếng (cả bản thu nếu không có).

| Ngưỡng | Giá trị | Bằng chứng |
|---|---|---|
| `silent` (chặn) | RMS cả bản thu < −60 dBFS hoặc toàn 0 | `q-silence-05`, `q-silence-3`: −∞ → `silent`. Cả hai model viết "you" cho chúng (benchmark p6-model-spike) → không bao giờ tới ASR |
| `short` (chặn) | < 200 ms có tiếng | 85 câu sạch: có tiếng min **300** ms (u062 "eight"), p10 460, median 740. `q-quiet-1` ("red" −30 dB, Whisper nhận đúng): 280 ms. `q-noise` (ồn trắng 0.3): **0** ms (sàn + 10 dB không khung nào đạt) → `short` → không tới ASR (model viết "You"). Ngưỡng 300 ms của D4 sẽ chặn nhầm `q-quiet-1` và sát u062 → hạ còn 200 ms. Độ dài cả bản thu < 300 ms vẫn là `too-short` (A05, `prepare.ts` `MIN_MS`) |
| `quiet` (cờ) | `rmsDb` < −45 dBFS | câu sạch −24.2…−15.9 dBFS; `q-quiet-1` −47.3, `q-quiet-2` −48.6 → `quiet`, vẫn tới ASR (Whisper nhận đúng cả hai) |
| `clipped` (cờ) | ≥ 3 % khung có \|x\| ≥ 0.99 | câu sạch 0 %; `q-clipped-1` 31.7 %, `q-clipped-2` 45.7 % ("three" → "B"). Trong e2e Chromium, tone biên độ 0.5 bị AGC của Chrome nâng ~6 dB → 8.8 % khung cắt → `clipped` (cờ bắt đúng) |
| khung có tiếng | ≥ −60 dBFS và ≥ sàn + 10 dB | −50 dBFS làm `q-quiet-1` chỉ còn 260 ms và u062 280 ms; −60 giữ chúng, ồn trắng vẫn 0 ms (không có khoảng cách với sàn). Tone đều không ngắt quãng cũng = `short` (WebKit e2e: oscillator liên tục → `short`) — đúng ý: âm đều không phải giọng |

`stereo44`/`stereo48`: không cờ (−23.4 / −22.5 dBFS). Mọi ngưỡng là seed: `p6-verification-pilot` đo lại trên giọng trẻ và thiết bị thật; `quiet`/`clipped` chỉ đi kèm evidence, chặn hay không do policy sau benchmark.

### Lỗi và hợp đồng

- `PreparedAudio` (`contracts.ts`) lỗi = `PrepareError`: `empty`, `too-large`, `decode-failed`, `not-finite`, `too-short`, `too-long`, `silent` (bỏ `clipped` vì chỉ là cờ). `CaptureHandle` thêm `level()`.
- `startCapture` trả `Capture` (= `CaptureHandle` + `mimeType`, `settings` của track, `ended`, `elapsedMs()`), lỗi `CaptureError.code`: `denied` (NotAllowed/Security), `no-microphone` (NotFound/Overconstrained), `unsupported` (không có API, NotSupportedError), `cancelled`, `too-large`, `failed`. `ended` settle khi Done hoặc chạm hạn (hạn = Done, D2) → UI chờ `ended` để sang Processing; `stop()` idempotent trả cùng promise.
- Hủy khi quyền đang chờ: handle chưa có nên UI gọi `cancelAll()` (cũng dùng cho đổi người/đổi thẻ/tắt Coach, B02). `startCapture` luôn `cancelAll()` trước (một phiên micro), epoch cũ hơn epoch lớn nhất đã thấy → `cancelled` không gọi `getUserMedia`.
- `AudioContext` của mức âm tạo **đồng bộ trong lần chạm** (trước `await getUserMedia`): iOS để AudioContext tạo sau đó ở trạng thái suspended → mức âm luôn 0. Đóng ở mọi đường ra. Kiểm trên iPad ở task 5.2.
- `prepareAudio`: decode bằng `OfflineAudioContext(1, 1, 16000).decodeAudioData` (đã resample về 16 kHz, như `bench/speaking.ts` `load()` đã kiểm trên Chromium + WebKit) rồi trung bình các kênh trong JS — không cần lượt render thứ hai. Vượt hạn ≤ 1 s (recorder dừng bằng hẹn giờ) → cắt về `maxMs`; hơn → `too-long`; trần 320 000 mẫu.
- `stopAllPlayback()` (`src/audio.ts`) = `stopAudio()` (MP3 + `speechSynthesis.cancel()`) + các player đăng ký qua `onStopAll` (Hear myself). `pagehide`/ẩn trang → `cancelAll()` + `stopAllPlayback()` (G18).
- "MUST NOT bắt đầu đọc trong lúc đang thu" (sửa ở verify): cờ `micOn` trong `src/audio.ts` (`setMicOn`/`micIsOn`, vài chục byte, không import lớp speaking), `capture.ts` bật từ lần chạm (kể cả khi quyền còn chờ) và tắt khi phiên micro cuối được thả; `speak()`, `playClip()`/`playTrack()` và `playLatest()` không làm gì khi cờ bật. Test: `capture.test.ts` "while the microphone is open…".
- `autoGainControl: true` (sửa ở verify, nói rõ mặc định của trình duyệt): nâng giọng bé nói nhỏ về vùng Whisper nhận đúng (`q-quiet-*`); quá đà thì cờ `clipped` bắt (tone đều 0.5 trong e2e Chromium → 8.8 % khung cắt — tín hiệu tổng hợp, không phải giọng). `p6-verification-pilot` đo trên thiết bị thật, policy có thể tắt.
- `startCapture` bị hủy khi quyền còn chờ: `cancelAll()` thả micro ngay (`micOn` tắt, AudioContext đóng), còn promise của `startCapture` chỉ settle (`cancelled`) khi trình duyệt trả lời hộp hỏi quyền — UI không được chờ promise đó sau Cancel. `prepareAudio` không hủy được: UI so `epoch` sau `await` và bỏ kết quả cũ.
- Bundle app: trước verify không đổi (`index-Do6T6DpX.js` 533 719 byte); cờ `micOn` thêm vài chục byte vào `src/audio.ts`. Chưa màn nào import `src/speaking/audio/` (không có `getUserMedia`/`MediaRecorder` trong bundle). `bench/recorder.html` chỉ chạy trên Vite dev.

### Kiểm thử

- Vitest (node, lớp giả tối thiểu): 5 tệp, 33 ca. A01 có thêm kiểm tĩnh: trong `src/` (trừ `*.test.ts`) chỉ `capture.ts` chứa `getUserMedia`.
- e2e `mic.spec.ts`: WAV tạo bằng `wav.ts` vào thư mục tạm của hệ điều hành mỗi lần chạy (Playwright xoá `test-results/`, và repo sạch không có fixture `say`) — tín hiệu giống giọng (tone 220 Hz biên độ 0.2, 3 âm tiết/giây sau 0.5 s lặng) thay cho `p2c-01-its-red-daniel.wav` (lớp này chưa nhận dạng, chỉ cần độ dài/mức/cờ). Từ chối quyền: Chromium headless không có hộp hỏi (`--deny-permission-prompts` + `grantPermissions([])` trả `NotSupportedError`) → dùng `--use-fake-ui-for-media-stream=deny` → `NotAllowedError` → `denied`.
- WebKit 27.2 của Playwright hỗ trợ ghi `audio/webm;codecs=opus` nên thứ tự MIME chọn WebM; ca `audio/mp4` (iPadOS < 18.4) chạy bằng cách che `isTypeSupported` — cả hai decode/resample đúng.

### Thủ công (task 5.2) — chưa chạy

Chưa có kết quả Chrome/iPad thật. Cách chạy: Chrome máy dev mở `http://localhost:5173/bench/recorder.html` (localhost là secure context). iPad cần HTTPS tới dev server: Vite 8 không có cờ `--https`, nên tạo chứng chỉ (vd. `mkcert <ip-máy-dev>`, cài CA lên iPad) và chạy tạm `vite --host` với `server.https` trỏ tới chứng chỉ (không commit), rồi mở `https://<ip-máy-dev>:5173/bench/recorder.html`; bench không bao giờ có trong `dist/` nên bản deploy không dùng được cho bước này. Kiểm: mở trang không có hỏi quyền; chạm → hỏi quyền; thu 3 s → nghe lại được; mức âm chuyển động; Cancel giữa chừng → chấm đỏ micro của trình duyệt tắt; quyền chờ rồi Cancel. Ghi kết quả vào đây.
