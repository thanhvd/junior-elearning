# Proposal

## Why

Coach cần thu giọng bé một cách an toàn trước khi có AI: chỉ mở micro sau thao tác, dừng mọi track khi hủy hay đổi người, chuyển bản thu sang PCM mono 16 kHz mà Whisper cần, chặn im lặng/âm hỏng trước khi gọi model, và cho bé nghe lại giọng mình mà không lưu gì (PHASE-6 §5.2, §3.4 "Hear your voice", §7.4). Mốc 6.2 (§9): "capture + playback + PCM 16 kHz đã test, chưa cần AI", ca A01–A06, A10, A13.

Change 3/9. Phụ thuộc `p6-inventory-compat` (kiểu `VoiceContext`, `CaptureHandle`, `PreparedAudio`) và `p6-model-spike` (fixture WAV). Ước lượng 6–10 giờ (§9).

## What Changes

- `startCapture(ctx, maxMs)` → `CaptureHandle { stop(): Promise<Blob>, cancel(): void, level(): number }`: xin quyền chỉ khi gọi (sau chạm), audio-only, `echoCancellation`/`noiseSuppression` nếu trình duyệt hỗ trợ, chọn MIME bằng `MediaRecorder.isTypeSupported` (`audio/webm;codecs=opus` → `audio/mp4` → mặc định), token vòng đời: quyền trả muộn sau khi hủy/đổi người → dừng track, không bắt đầu thu. Giới hạn 6/12/20 s theo loại câu, blob ≤ 8 MiB.
- `prepareAudio(blob, maxMs)` → `PreparedAudio`: decode bằng Web Audio, downmix mono, resample 16 000 Hz bằng `OfflineAudioContext`, kiểm mẫu hữu hạn, ≤ 320 000 mẫu; lỗi có mã (`empty`, `too-short`, `too-long`, `decode-failed`, `not-finite`, `too-large`).
- Kiểm chất lượng thuần (`quality.ts`): độ dài, RMS (cờ < −45 dBFS), tỉ lệ cắt (|x| ≥ 0.99 trên ≥ 3% khung), khoảng có tiếng; im lặng tuyệt đối/0 byte/NaN không bao giờ tới ASR; ngưỡng chỉ là seed cho benchmark.
- Nghe lại: một object URL trong RAM cho lần thu mới nhất, thu lần mới hoặc rời thẻ thì dừng và `revoke`; dừng TTS/âm thanh đang phát trước khi thu.
- Mức âm sống (AnalyserNode RMS) và đồng hồ đếm lên cho màn Listening (inventory P22).
- Harness dev `bench/recorder.html` để e2e trước khi có UI Coach.

## Capabilities

### New Capabilities
- `voice-capture`: quyền micro theo thao tác, thu/dừng/hủy, PCM 16 kHz, kiểm chất lượng, nghe lại tạm thời, dọn tài nguyên.

### Modified Capabilities
- `speech-prompts`: đọc câu hỏi/ví dụ không bao giờ chạy cùng lúc ghi âm.

## Impact

- Mã mới: `src/speaking/audio/capture.ts`, `prepare.ts`, `quality.ts`, `replay.ts`, `level.ts` (+ `*.test.ts`), `src/speaking/audio/wav.ts` (tạo WAV/tone trong test), `bench/recorder.html`, `e2e/mic.spec.ts`.
- Sửa nhỏ: `src/audio.ts` (hàm `stopAllPlayback()` dùng trước khi thu).
- Không dependency mới. Không lưu gì vào localStorage.
