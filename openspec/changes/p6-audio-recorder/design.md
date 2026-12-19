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

`quality(pcm)` trả cờ: `silent` (mọi mẫu 0 hoặc RMS < −60 dBFS), `quiet` (RMS < −45 dBFS), `clipped` (≥ 3% khung 20 ms có |x| ≥ 0.99), `short` (< 300 ms có tiếng), `voicedMs`. `silent`/`short`/lỗi decode → không gọi ASR, kết quả kỹ thuật ("Let's speak again." / "Move a little closer to the microphone."). `quiet`/`clipped` chỉ là cờ gửi kèm evidence; chặn hay không do policy sau benchmark (§5.2 "chỉ chặn lỗi mềm dựa trên kết quả benchmark"). Không bao giờ là điểm phát âm.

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
